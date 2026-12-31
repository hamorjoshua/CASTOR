import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, legal, simulateAction, forecast, personalities} from '../src/engine.js';

function plan(personality, fields = {}) {
  const start = {...initialState(personality), ...fields};
  const before = structuredClone(start);
  const orders = forecast(start);
  assert.deepEqual(orders, forecast(start));
  assert.deepEqual(orders.state, simulateAction(start, {type: 'end'}));
  assert.deepEqual(start, before);
  return orders;
}

test('the original campaign is the default and the aim can differ from the endpoint', () => {
  assert.deepEqual(initialState(), initialState('glory'));
  assert.throws(() => initialState('unknown'), RangeError);
  const {aims, path, supplies, state} = plan('glory');
  assert.deepEqual(aims, [{target: 0, motive: 'battle'}]);
  assert.deepEqual(path, [7, 2, 1]);
  assert.equal(state.p, 1);
  assert.deepEqual(supplies, {forage: 1, depots: 0, march: 3, assault: 2, hold: 0});
});

test('Maro chooses plunder with three in camp, a depot first with two', () => {
  const rich = plan('greedy', {energy: 3});
  assert.deepEqual(rich.aims, [{target: 1, motive: 'plunder'}]);
  assert.deepEqual(rich.path, [7, 2, 1]);
  assert.equal(rich.state.hp, 4);
  const low = plan('greedy', {energy: 2});
  assert.deepEqual(low.aims, [{target: 3, motive: 'provisions'}, {target: 1, motive: 'plunder'}]);
  // The last ration reaches D1. The depot pays for the return over C1.
  assert.deepEqual(low.path, [7, 2, 3, 2, 1]);
  assert.deepEqual(low.supplies, {forage: 1, depots: 2, march: 5, assault: 0, hold: 0});
  assert.deepEqual(low.state.cd, [1, 0, 0, 0]);
  assert.equal(low.state.status, 'lost');
  assert.equal(low.state.hp, 6);
});

test('Maro skips empty stores, the current square and roads closed by a garrison', () => {
  const empty = plan('greedy', {p: 2, energy: 2, cd: [1, 2, 1, 2]});
  assert.deepEqual(empty.aims, [{target: 1, motive: 'plunder'}]);
  const here = plan('greedy', {p: 3, energy: 1});
  assert.deepEqual(here.aims, [{target: 5, motive: 'provisions'}]);
  assert.deepEqual(here.path, [2, 7]);
  const diverted = plan('greedy', {energy: 2, cd: [0, 1, 0, 0], lock: 7});
  assert.deepEqual(diverted.path, [13, 14, 19, 14, 9]);
  assert.deepEqual(diverted.aims.map(a => a.target), [19, 9]);
  assert.equal(diverted.state.status, 'lost');
});

test('with only forage, Maro demands an immediate prize and prefers grain to plunder', () => {
  const wait = plan('greedy', {p: 3, energy: 0});
  assert.deepEqual(wait.aims, [{target: 3, motive: 'wait'}]);
  assert.deepEqual(wait.path, []);
  assert.equal(wait.supplies.hold, 1);
  assert.deepEqual(plan('greedy', {p: 2, energy: 0}).path, [3, 2, 1]);
  assert.deepEqual(plan('greedy', {p: 2, energy: 0, cd: [1, 0, 0, 0]}).path, [1]);
});

test('Maro goes around camps and can spend more than six with a mid-march resupply', () => {
  const orders = plan('greedy', {p: 2, energy: 6, score: 3, goals: [9, 15, 23]});
  assert.deepEqual(orders.aims, [{target: 9, motive: 'plunder'}]);
  assert.deepEqual(orders.path, [7, 12, 13, 14, 9]);
  const full = plan('greedy', {p: 0, energy: 6, score: 3, goals: [9, 15, 23]});
  assert.deepEqual(full.path, [5, 10, 15]);
  assert.deepEqual(full.supplies, {forage: 0, depots: 1, march: 3, assault: 4, hold: 0});
  assert.equal(full.state.hp, 4);
  assert.equal(full.state.status, 'lost');
});

test('Cavor uses the closest allied walls, breaking ties by row, then column', () => {
  const two = {score: 6, goals: [9, 23]};
  const home = plan('coward', two);
  assert.deepEqual(home.aims, [{target: 1, motive: 'shelter'}]);
  assert.deepEqual(home.path, [7, 2, 1]);
  assert.equal(home.supplies.hold, 2);
  assert.equal(home.state.energy, 2);
  const diverted = plan('coward', {...two, lock: 7});
  assert.deepEqual(diverted.path, [11, 10, 15]);
  assert.equal(diverted.state.lock, null);
  const inside = plan('coward', {...two, p: 1});
  assert.deepEqual(inside.path, []);
  assert.equal(inside.supplies.hold, 5);
});

test('taking casualties reverses Cavor’s preference and closing the pass reverses it again', () => {
  const s = {p: 2, goals: [9, 15, 23], score: 3};
  assert.deepEqual(plan('coward', s).path, [1]);
  const injured = plan('coward', {...s, hp: 4});
  assert.deepEqual(injured.aims, [{target: 12, motive: 'retreat'}]);
  assert.deepEqual(injured.path, [7, 12]);
  assert.deepEqual(plan('coward', {...s, hp: 4, lock: 7}).path, [1]);
});

test('Cavor refuses unsafe roads, even if the only alternative is to halt', () => {
  const stranded = plan('coward', {p: 3, energy: 2, lock: 2});
  assert.deepEqual(stranded.aims, [{target: 3, motive: 'blocked'}]);
  assert.deepEqual(stranded.path, []);
  assert.equal(stranded.supplies.hold, 3);
  assert.equal(stranded.state.turn, 3);
  const flight = plan('coward', {p: 0, hp: 2, energy: 3});
  assert.deepEqual(flight.path, [5, 10, 11, 12]);
  assert.deepEqual(flight.supplies, {forage: 1, depots: 2, march: 4, assault: 0, hold: 2});
  assert.equal(flight.state.hp, 2);
  assert.deepEqual(flight.state.cd, [0, 1, 0, 0]);
});

test('Orlen wants a new crossroads, preferring allied spectators over more approaches', () => {
  const opening = plan('vain');
  assert.deepEqual(opening.aims, [{target: 2, motive: 'display'}]);
  assert.deepEqual(opening.path, [7, 2]);
  assert.equal(opening.supplies.hold, 3);
  const league = {score: 3, goals: [9, 15, 23]};
  const audience = plan('vain', {...league, p: 17, energy: 0});
  assert.deepEqual(audience.aims, [{target: 2, motive: 'ovation'}]);
  assert.deepEqual(audience.path, [12]);
  assert.deepEqual(plan('vain', {...league, p: 2}).path, [7, 12]);
});

test('garrisoning B3 demotes C3 without blocking the march from C2', () => {
  const start = initialState('vain');
  const north = {type: 'step', to: 7};
  const posted = simulateAction(start, {type: 'lock', to: 11});
  const open = simulateAction(start, north);
  const closed = simulateAction(posted, north);
  assert.ok(legal(closed, {type: 'step', to: 12}));
  assert.deepEqual(forecast(open).path, [12]);
  assert.deepEqual(forecast(closed).path, [2]);
});

for (const id of personalities) {
  test(`${id} keeps the common move costs, immediate victory, season end and terminal state`, () => {
    const start = initialState(id);
    const lock = simulateAction(start, {type: 'lock', to: 7});
    assert.equal(lock.energy, 2);
    assert.equal(legal(lock, {type: 'step', to: 7}), false);
    assert.ok(!forecast(lock).path.includes(7));
    const last = {...start, turn: 11, p: 22, score: 9, goals: [23], energy: 1};
    const end = plan(id, last);
    assert.equal(end.state.status, 'lost');
    assert.equal(end.state.turn, 12);
    const won = simulateAction(last, {type: 'step', to: 23});
    assert.equal(won.personality, id);
    assert.equal(won.status, 'won');
    assert.equal(won.energy, 0);
    assert.deepEqual(forecast(won).state, won);
    assert.deepEqual(forecast(won).aims, []);
  });
}
