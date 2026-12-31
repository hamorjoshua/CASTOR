import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, legal, forecast, simulateAction, personalities, neighbors} from '../src/engine.js';
import {boards, geography, regions} from '../src/geography.js';
import {intention, warning, validArmy} from '../src/campaign.js';
import {victorySearch} from '../src/inquiry.js';
import {studyOpenings, compareOpenings} from '../tools/openings.js';

// Per pairing: reachable states, wins, first day, viable openings, openings
// viable only with this consul, immediate opening defeats.
const expected = {
  heartland: {openings: 399, shared: 35,
    glory: [94627, 225, 7, 95, 7, 121],
    greedy: [111471, 475, 5, 207, 88, 126],
    coward: [53055, 83, 9, 106, 18, 0],
    vain: [82039, 117, 7, 90, 28, 28]
  },
  pass: {openings: 319, shared: 1,
    glory: [32390, 2, 11, 40, 19, 116],
    greedy: [47072, 137, 7, 171, 115, 114],
    coward: [30378, 44, 9, 48, 10, 0],
    vain: [35139, 50, 9, 22, 2, 28]
  },
  granaries: {openings: 1707, shared: 87,
    glory: [117181, 70, 7, 213, 17, 749],
    greedy: [177329, 288, 7, 481, 139, 539],
    coward: [143606, 65, 7, 460, 74, 0],
    vain: [125446, 133, 7, 121, 2, 280]
  },
  frontier: {openings: 368, shared: 13,
    glory: [15844, 28, 5, 75, 22, 72],
    greedy: [19256, 7, 9, 58, 8, 135],
    coward: [20227, 3, 9, 81, 13, 0],
    vain: [19719, 14, 7, 111, 26, 27]
  },
  peninsula: {openings: 187, shared: 0,
    glory: [15997, 42, 7, 21, 2, 61],
    greedy: [19095, 78, 7, 54, 20, 79],
    coward: [12666, 15, 9, 27, 7, 0],
    vain: [12270, 29, 7, 42, 7, 10]
  },
  crossroads: {openings: 314, shared: 45,
    glory: [31290, 90, 7, 100, 8, 53],
    greedy: [44566, 268, 5, 156, 29, 144],
    coward: [32883, 71, 7, 167, 24, 0],
    vain: [30762, 31, 9, 189, 34, 33]
  }
};

function checkHandover(s, child) {
  const orders = forecast(s);
  assert.deepEqual(orders.state, child);
  assert.equal(child.region, s.region);
  assert.equal(child.personality, s.personality);
  const motive = intention(s, orders);
  assert.ok(motive);
  assert.doesNotMatch(motive + warning(s, child), /undefined|NaN/);
  const {depots} = geography(s);
  const cd = [...s.cd], {supplies, path} = orders;
  let p = s.p, balance = Math.min(6, s.energy + 1), collected = 0;
  for (const q of path) {
    assert.ok(neighbors(p, s).includes(q) && q !== s.lock);
    if (s.personality === 'coward' || s.personality === 'greedy') assert.ok(!s.scars.includes(q));
    if (s.personality === 'coward') assert.ok(!s.goals.includes(q));
    assert.ok(balance > 0);
    balance--;
    const i = depots.indexOf(q);
    if (i !== -1 && !cd[i]) {
      const gain = Math.min(6 - balance, 2);
      balance += gain;
      collected += gain;
      cd[i] = 2;
    }
    p = q;
  }
  assert.equal(child.p, p);
  assert.deepEqual(child.cd, cd.map(t => Math.max(0, t - 1)));
  assert.deepEqual(supplies, {
    forage: s.energy < 6 ? 1 : 0, depots: collected, march: path.length,
    assault: child.hp < s.hp ? balance : 0, hold: child.hp < s.hp ? 0 : balance
  });
  if (child.status === 'playing') {
    assert.equal(child.energy, 2);
    assert.equal(child.turn, s.turn + 2);
    assert.equal(child.lock, null);
  }
}

function checkSolution(region, id, result) {
  for (const personality of personalities) {
    let s = initialState(personality, region);
    for (const order of result.winningLine) {
      if (!legal(s, order)) break;
      s = simulateAction(s, order);
    }
    if (id === personality) {
      assert.equal(s.status, 'won');
      assert.equal(s.score, 12);
      assert.equal(s.turn, result.earliestWinDay);
    } else {
      assert.notEqual(s.status, 'won', `${id}’s solution transferred to ${personality}`);
    }
  }
}

test('the regression table covers each combination exactly once', () => {
  assert.deepEqual(Object.keys(expected), regions);
  assert.equal(regions.length * personalities.length, 24);
  assert.equal(new Set(regions.map(id => boards[id].rows.join(''))).size, regions.length);
});

for (const region of regions) {
  test(`${region} · exhaust all four campaigns, verify every inquiry position and replay each win`, () => {
    const reports = {};
    for (const id of personalities) {
      const earliest = victorySearch();
      let checked = 0;
      const result = studyOpenings(id, {
        region,
        onHandover: checkHandover,
        onPosition(state, day) {
          assert.ok(validArmy(state));
          assert.equal(earliest(state), day);
          checked++;
        }
      });
      assert.equal(checked, result.reachableStates);
      assert.ok(result.winnable);
      assert.equal(result.openings.length, expected[region].openings);
      checkSolution(region, id, result);
      reports[id] = result;
    }
    const {only, shared, fastestWithAll} = compareOpenings(reports);
    assert.equal(shared, expected[region].shared);
    assert.equal(fastestWithAll, 0);
    for (const id of personalities) {
      const {reachableStates, winningStates, earliestWinDay, openings} = reports[id];
      const viable = openings.filter(o => o.earliestWinDay !== null).length;
      const immediate = openings.filter(o => o.immediateDefeat).length;
      assert.ok(only[id] > 0);
      assert.deepEqual([reachableStates, winningStates, earliestWinDay, viable, only[id], immediate],
        expected[region][id], id);
    }
  });
}
