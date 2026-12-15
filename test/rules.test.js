import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../src/engine.js';
import {createRules} from '../src/engine.js';
import {maps, defaultMap, mapProblems} from '../src/maps.js';
import {consuls, routesFrom, nearest} from '../src/consuls.js';
import {solve} from '../tools/solver.js';

const corridor = {
  id: 'corridor', width: 6, height: 2,
  walls: [7, 8, 9, 10], towns: [5, 11], strongholds: [0], depots: [],
  start: 2, supplies: 2, strength: 6, days: 12
};

test('the default rules are the original board with Vellor', () => {
  const rules = createRules();
  assert.equal(rules.map, maps.plains);
  assert.equal(rules.consul, consuls.glory);
  assert.deepEqual(rules.initialState(), engine.initialState());
  for (let p = 0; p < 25; p++) assert.deepEqual(rules.neighbors(p), engine.neighbors(p));
  assert.deepEqual([engine.goals, engine.chargers, engine.corners, engine.walls],
    [defaultMap.towns, defaultMap.depots, defaultMap.strongholds, defaultMap.walls]);
});

test('maps of other sizes use their own width for roads and their own day limit', () => {
  const rules = createRules({...corridor, days: 4});
  assert.deepEqual(rules.neighbors(0), [1, 6]);
  assert.deepEqual(rules.neighbors(5), [4, 11]);
  assert.deepEqual(rules.neighbors(6), [0]);   // 7 is a wall
  assert.deepEqual(rules.neighbors(11), [5]);  // 10 is a wall
  let s = rules.initialState();
  assert.deepEqual([s.p, s.energy, s.cd], [2, 2, []]);
  s = rules.simulateAction(s, {type: 'step', to: 3});
  s = rules.simulateAction(s, {type: 'step', to: 4});
  const orders = rules.forecast(s);
  assert.deepEqual(orders.path, [3]);          // no supplies left: forage for one stage
  assert.equal(orders.state.status, 'playing');
  s = rules.simulateAction(s, {type: 'end'});
  assert.deepEqual(s, orders.state);
  assert.deepEqual([s.turn, s.p, s.energy], [3, 3, 2]);
  s = rules.simulateAction(s, {type: 'end'});
  assert.equal(s.status, 'lost');              // day 4 ended
});

test('the number of towns sets the victory', () => {
  const rules = createRules({...corridor, supplies: 4});
  let s = rules.initialState();
  for (const to of [3, 4, 5, 11]) s = rules.simulateAction(s, {type: 'step', to});
  assert.equal(s.score, 6);
  assert.equal(s.status, 'won');
});

test('map problems are reported, and invalid maps are refused', () => {
  assert.deepEqual(mapProblems(defaultMap), []);
  assert.deepEqual(mapProblems(corridor), []);
  assert.match(mapProblems({...corridor, towns: [5, 7]}).join(), /both walls and towns/);
  assert.match(mapProblems({...corridor, depots: [12]}).join(), /outside the map/);
  assert.match(mapProblems({...corridor, start: 0}).join(), /cannot start on strongholds/);
  assert.match(mapProblems({...corridor, towns: []}).join(), /at least one town/);
  assert.match(mapProblems({...corridor, days: 0}).join(), /days/);
  assert.throws(() => createRules({...corridor, width: 1}), /Invalid map/);
});

test('a co-consul is a swappable route rule and the forecast stays exact', () => {
  // A test colleague who marches on the nearest depot instead of a stronghold.
  const quartermaster = {id: 'quartermaster',
    route: (s, board) => nearest(routesFrom(s, board), board.map.depots)};
  const rules = createRules(defaultMap, quartermaster);
  const s = rules.initialState();
  const orders = rules.forecast(s);
  assert.deepEqual(orders.path, [7, 2, 3]);   // C2, C1, then the depot at D1
  assert.equal(orders.state.energy, 2);       // the depot halts him; your day adds 2
  assert.deepEqual(rules.simulateAction(s, {type: 'end'}), orders.state);
  assert.notDeepEqual(orders.path, engine.forecast(s).path);
});

test('a co-consul who chooses an illegal stage is caught', () => {
  const rules = createRules(defaultMap, {id: 'deserter', route: () => [24]});
  assert.throws(() => rules.forecast(rules.initialState()), /illegal stage/);
});

test('the solver measures any map', () => {
  const result = solve({rules: createRules(corridor)});
  assert.equal(result.winnable, true);
  assert.equal(result.earliestWinDay, 5);
  let s = createRules(corridor).initialState();
  for (const a of result.winningLine) s = createRules(corridor).simulateAction(s, a);
  assert.equal(s.status, 'won');
});
