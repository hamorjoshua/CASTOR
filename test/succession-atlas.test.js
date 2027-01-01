import test from 'node:test';
import assert from 'node:assert/strict';
import {commander, forecast, initialState, legal, personalities, retain, simulateAction} from '../src/engine.js';
import {regions} from '../src/geography.js';
import {validArmy} from '../src/campaign.js';
import {victorySearch} from '../src/inquiry.js';
import {changesToOpenings, studyOpenings} from '../tools/openings.js';

// States, wins, wins after day six, openings rescued, openings invalidated,
// schedules changing viability, schedules changing both ways, early finishes.
const counts = {
  heartland: [1009895, 2619, 2613, 719, 269, 11, 1, 3],
  pass: [474429, 1162, 1162, 812, 427, 12, 5, 0],
  granaries: [1681775, 1799, 1799, 757, 931, 12, 8, 0],
  frontier: [233809, 256, 253, 356, 294, 12, 0, 3],
  peninsula: [192995, 575, 575, 330, 106, 12, 4, 0],
  crossroads: [440480, 1542, 1494, 692, 255, 12, 4, 3]
};

function replay(army, {winningLine, earliestWinDay}) {
  for (const order of winningLine) {
    assert.ok(legal(army, order));
    army = simulateAction(army, order);
  }
  assert.equal(army.status, 'won');
  assert.equal(army.turn, earliestWinDay);
}

function verify(region, personality, successor) {
  const earliest = victorySearch();
  let checked = 0;
  const result = studyOpenings(personality, {
    region, successor,
    onHandover(s, child) {
      // Compare with the existing one-consul rules on this exact army.
      // This expectation is deliberately independent of the schedule helper.
      const id = s.turn === 1 || s.turn === 3 ? personality : successor;
      assert.equal(commander(s), id);
      assert.equal(child.personality, personality);
      assert.equal(child.successor, successor);
      const fixed = forecast({...retain(s), personality: id});
      const actual = forecast(s);
      assert.deepEqual(actual.state, child);
      assert.deepEqual(actual, {...fixed, state: {...fixed.state, personality, successor}});
    },
    onPosition(s, day) {
      assert.ok(validArmy(s));
      assert.equal(earliest(s), day);
      checked++;
    }
  });
  assert.equal(checked, result.reachableStates);
  const army = initialState(personality, region, successor);
  assert.ok(result.afterTransfer.winningStates > 0);
  assert.ok(result.afterTransfer.earliestWinDay > 6);
  replay(army, result);
  replay(army, result.afterTransfer);
  return result;
}

for (const region of regions) {
  test(`${region} · all 12 appointments agree with the inquiry and win after succession`, () => {
    const cases = [];
    for (const personality of personalities) {
      const baseline = studyOpenings(personality, {region});
      for (const successor of personalities) {
        if (successor === personality) continue;
        const r = verify(region, personality, successor);
        const {rescued, invalidated} = changesToOpenings(baseline, r);
        cases.push([r.reachableStates, r.winningStates, r.afterTransfer.winningStates,
          rescued, invalidated, Number(!!(rescued || invalidated)),
          Number(!!(rescued && invalidated)), Number(r.earliestWinDay < 6)]);
      }
    }
    assert.equal(cases.length, 12);
    assert.deepEqual(cases[0].map((_, i) => cases.reduce((sum, row) => sum + row[i], 0)), counts[region]);
  });
}
