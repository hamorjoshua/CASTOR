import test from 'node:test';
import assert from 'node:assert/strict';
import {chargers, forecast, initialState, legal, neighbors, personalities, simulateAction} from '../src/engine.js';
import {intention} from '../src/campaign.js';
import {consuls} from '../src/consuls.js';
import {compareOpenings, studyOpenings} from '../tools/openings.js';

const campaigns = {
  glory: {
    reachableStates: 94627, winningStates: 225, earliestWinDay: 7,
    winsByDay: {7: 7, 9: 77, 11: 141}, viable: 95, immediate: 121, handovers: 80605
  },
  greedy: {
    reachableStates: 111471, winningStates: 475, earliestWinDay: 5,
    winsByDay: {5: 2, 7: 24, 9: 146, 11: 303}, viable: 207, immediate: 126, handovers: 95572
  },
  coward: {
    reachableStates: 53055, winningStates: 83, earliestWinDay: 9,
    winsByDay: {9: 22, 11: 61}, viable: 106, immediate: 0, handovers: 45786
  },
  vain: {
    reachableStates: 82039, winningStates: 117, earliestWinDay: 7,
    winsByDay: {7: 3, 9: 31, 11: 83}, viable: 90, immediate: 28, handovers: 70326
  }
};

// The same legal day-one drafts in each campaign. Numbers are earliest
// winning days, "lost" is immediate, null is a live but unwinnable position.
const forks = [
  {steps: [], glory: 'lost', greedy: 'lost', coward: null, vain: 11},
  {steps: [13], lock: 12, glory: 'lost', greedy: 'lost', coward: null, vain: 9},
  {steps: [7, 2], lock: 7, glory: 'lost', greedy: 'lost', coward: 11, vain: 'lost'},
  {steps: [7, 12], lock: 11, glory: 11, greedy: null, coward: null, vain: null},
  {steps: [17, 22, 21, 22, 17], glory: null, greedy: 9, coward: null, vain: null},
  {steps: [11, 10, 5, 10, 15, 20, 21, 22], lock: 17, glory: 9, greedy: 'lost', coward: 11, vain: 11},
  {steps: [11, 10, 5, 10, 15, 20, 21, 22, 23, 24], glory: 'lost', greedy: 'lost', coward: 9, vain: null}
];

// Reconstruct the march and its supply balance from the public forecast at
// every reachable handover, including orders that converge on the same state.
function checkOrders(s, child) {
  const orders = forecast(s);
  const {path, supplies} = orders;
  assert.deepEqual(orders.state, child);
  const quote = intention(s, orders);
  assert.ok(quote);
  assert.doesNotMatch(quote, /undefined/);
  let p = s.p, balance = Math.min(6, s.energy + 1);
  const cd = [...s.cd];
  for (const q of path) {
    assert.ok(neighbors(p).includes(q) && q !== s.lock);
    if (s.personality === 'coward' || s.personality === 'greedy') assert.ok(!s.scars.includes(q));
    if (s.personality === 'coward') assert.ok(!s.goals.includes(q));
    assert.ok(balance > 0);
    balance--;
    const i = chargers.indexOf(q);
    if (i !== -1 && !cd[i]) {
      balance = Math.min(6, balance + 2);
      cd[i] = 2;
    }
    p = q;
  }
  assert.equal(child.p, p);
  assert.deepEqual(child.cd, cd.map(t => Math.max(0, t - 1)));
  assert.equal(supplies.forage, s.energy < 6 ? 1 : 0);
  assert.equal(supplies.march, path.length);
  assert.equal(supplies.depots, balance + path.length - s.energy - supplies.forage);
  assert.equal(supplies.assault, child.hp < s.hp ? balance : 0);
  assert.equal(supplies.hold, child.hp < s.hp ? 0 : balance);
  if (s.personality === 'coward') assert.equal(s.hp, child.hp);
  if (child.status === 'playing') {
    assert.equal(child.energy, 2);
    assert.equal(child.lock, null);
    assert.equal(child.turn, s.turn + 2);
  }
}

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

test('opening comparisons align identical orders, even if returned in a different order', () => {
  const opening = (to, day) => ({line: [{type: 'step', to}], earliestWinDay: day});
  const a = {earliestWinDay: 5, openings: [opening(7, 5), opening(11, 9), opening(13, null), opening(17, 7)]};
  const b = {earliestWinDay: 7, openings: [opening(17, 9), opening(13, 7), opening(11, null), opening(7, 7)]};
  assert.deepEqual(compareOpenings({a, b}), {only: {a: 1, b: 1}, shared: 2, fastestWithAll: 1});
  assert.throws(() => compareOpenings({a, b: {...b, openings: []}}), /different opening orders/);
});

for (const [id, expected] of Object.entries(campaigns)) {
  test(`${id} exhausts the fixed board and replays an earliest victory`, () => {
    let checked = 0;
    const {winningLine, openings, winnable, ...counts} = studyOpenings(id, {
      onHandover(s, child) {
        checkOrders(s, child);
        checked++;
      }
    });
    const {viable, immediate, handovers, ...summary} = expected;
    assert.equal(checked, handovers);
    assert.equal(winnable, true);
    assert.deepEqual(counts, summary);
    assert.equal(consuls[id].firstWin, counts.earliestWinDay);
    const last = replay(id, winningLine);
    assert.equal(last.status, 'won');
    assert.equal(last.turn, expected.earliestWinDay);
    assert.equal(last.score, 12);

    // Playing this exact solution under any *other* colleague breaks down.
    for (const other of personalities.filter(name => name !== id)) {
      let s = initialState(other);
      for (const order of winningLine) {
        if (!legal(s, order)) break;
        s = simulateAction(s, order);
      }
      assert.notEqual(s.status, 'won', `${id} solution also won with ${other}`);
    }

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
    }
    for (const fork of forks) {
      const line = fork.steps.map(to => ({type: 'step', to}));
      if (fork.lock != null) line.push({type: 'lock', to: fork.lock});
      assert.equal(results.get(JSON.stringify(replay(id, line))), fork[id], JSON.stringify(line));
    }
  });
}
