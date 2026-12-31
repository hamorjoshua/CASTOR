import test from 'node:test';
import assert from 'node:assert/strict';
import * as engine from '../src/engine.js';
import {boards, regions} from '../src/geography.js';
import {intention, terrain, validArmy} from '../src/campaign.js';
import {map, thumbnail, reviewMap} from '../src/map.js';
import {victorySearch} from '../src/inquiry.js';
import {solve} from '../tools/solver.js';

const {initialState, legal, simulateAction, neighbors, personalities, forecast} = engine;
const lock = to => ({type: 'lock', to});

test('each survey is connected and keeps the same army, landmarks, costs and orthogonal movement', () => {
  assert.throws(() => initialState('glory', 'unknown'), /region/);
  for (const region of regions) {
    const b = boards[region];
    const s = initialState('glory', region);
    assert.equal(b.rows.length, 5);
    for (const row of b.rows) assert.match(row, /^[.TCD^~]{5}$/);
    assert.equal(b.towns.length, 4);
    assert.equal(b.camps.length, 4);
    assert.equal(b.depots.length, 4);
    assert.equal(new Set(Object.values(b.townNames)).size, 4);
    assert.equal(terrain(s, 12), 'plain');
    assert.deepEqual([s.p, s.turn, s.score, s.hp, s.energy, s.lock, ...s.cd], [12,1,0,6,4,null,0,0,0,0]);
    const reachable = new Set([12]);
    const blocked = [...b.mountains, ...b.sea];
    for (const p of reachable) {
      const origin = {...s, p};
      for (let q = 0; q < 25; q++) {
        const distance = Math.abs(p % 5 - q % 5) + Math.abs(Math.floor(p / 5) - Math.floor(q / 5));
        const linked = distance === 1 && !blocked.includes(q);
        const order = {type: 'step', to: q};
        assert.equal(neighbors(p, s).includes(q), linked);
        assert.equal(legal(origin, order), linked);
        assert.equal(legal(origin, lock(q)), linked && terrain(s, q) === 'plain');
        if (!linked) continue;
        reachable.add(q);
        const next = simulateAction(origin, order);
        assert.equal(next.energy, b.depots.includes(q) ? 6 : 3);
        assert.equal(next.score, b.towns.includes(q) ? 3 : 0);
        assert.equal(next.hp, b.camps.includes(q) ? 4 : 6);
        if (legal(origin, lock(q))) assert.equal(simulateAction(origin, lock(q)).energy, 2);
      }
    }
    assert.equal(reachable.size + blocked.length, 25);
  }
});

test('the charts, replay exhibit and live map all show the same terrain', () => {
  for (const region of regions) {
    const s = initialState('greedy', region), board = boards[region];
    const {path, aims} = forecast(s);
    const live = map(s, 'step', path, aims);
    assert.equal(live.match(/data-do="cell-/g).length, 25);
    assert.ok(live.includes(board.name));
    for (const name of Object.values(board.townNames)) assert.ok(live.includes(name));
    for (const node of [live, thumbnail(region), reviewMap(s, path, aims)]) {
      assert.equal(node.match(/class="square /g).length, 25);
      assert.equal((node.match(/class="square mountains/g) ?? []).length, board.mountains.length);
      assert.equal((node.match(/class="square sea/g) ?? []).length, board.sea.length);
      assert.equal(node.match(/class="square town/g).length, 4);
      assert.equal(node.match(/class="square stronghold/g).length, 4);
      assert.equal(node.match(/class="square depot/g).length, 4);
      assert.doesNotMatch(node, /undefined|NaN|winning continuation|inquiry/i);
    }
    assert.doesNotMatch(thumbnail(region) + reviewMap(s, path, aims), /<button/);
  }
});

test('a broken save cannot introduce an invalid search horizon, camp, depot or army', () => {
  const army = initialState();
  for (const invalid of [{turn: 12}, {turn: -1}, {energy: 7}, {hp: 0}, {cd: []}, {goals: [1,1,1,1]},
    {p: 6}, {scars: []}, {score: 12}, {lock: 55}, {personality: 'unknown'}]) {
    assert.equal(validArmy({...army, ...invalid}), false);
  }
});

// Restrict which existing orders the solver considers. Neither the campaign
// nor its victory condition is modified, even in these counterfactual tests.
function firstDay(region, id, allowed) {
  const rules = {...engine, legal: (s, a) => legal(s, a) && allowed(s, a)};
  return solve({start: initialState(id, region), rules}).earliestWinDay;
}

test('garrisons are essential for Vellor in the pass and for Cavor and Orlen on the frontier', () => {
  const noGarrison = (_, a) => a.type !== 'lock';
  assert.equal(firstDay('pass', 'glory', noGarrison), null);
  assert.equal(firstDay('frontier', 'coward', noGarrison), null);
  assert.equal(firstDay('frontier', 'vain', noGarrison), null);
});

test('the Granaries punish leaving every depot untouched', () => {
  const untouched = (s, a) => simulateAction(s, a).cd.every(n => n === 0);
  assert.deepEqual(personalities.map(id => firstDay('granaries', id, untouched)), [11, null, null, null]);
});

test('every frontier victory requires casualties', () => {
  for (const p of boards.frontier.towns) {
    assert.ok(boards.frontier.roads[p].some(q => boards.frontier.camps.includes(q)));
  }
  const fullStrength = (s, a) => simulateAction(s, a).hp === 6;
  for (const id of personalities) assert.equal(firstDay('frontier', id, fullStrength), null);
});

test('Vellor must receive command at a dead end at least once on the peninsula', () => {
  const safeHandover = (s, a) => a.type !== 'end' || neighbors(s.p, s).length > 1;
  assert.equal(firstDay('peninsula', 'glory', safeHandover), null);
  assert.equal(boards.peninsula.towns.filter(p => boards.peninsula.roads[p].length === 1).length, 3);
});

function opening(region, id, line) {
  let s = initialState(id, region);
  for (const item of line) {
    const order = typeof item === 'number' ? {type: 'step', to: item} : item;
    assert.ok(legal(s, order));
    s = simulateAction(s, order);
  }
  const orders = forecast(s);
  return {s, ...orders, quote: intention(s, orders), day: victorySearch()(orders.state)};
}

test('the side of the pass you close decides whether Vellor can still win', () => {
  assert.deepEqual(boards.pass.roads[12], [11, 13]);
  const east = opening('pass', 'glory', [lock(11)]);
  const west = opening('pass', 'glory', [lock(13)]);
  assert.deepEqual(east.path, [13, 8, 3]);
  assert.deepEqual(west.path, [11, 6, 1, 0]);
  assert.deepEqual([east.day, west.day], [11, null]);
  assert.equal(west.state.status, 'playing');
});

test('spending two extra supplies at the same position turns Maro away from a sack', () => {
  const rich = opening('granaries', 'greedy', [7]);
  const poor = opening('granaries', 'greedy', [7, 12, 7]);
  assert.deepEqual({...rich.s, energy: 1}, poor.s);
  assert.equal(rich.aims[0].motive, 'plunder');
  assert.equal(rich.state.status, 'lost');
  assert.equal(poor.aims[0].motive, 'provisions');
  assert.equal(poor.day, 11);
});

test('the competing junctions at the crossroads can be manipulated without changing supplies', () => {
  assert.equal(boards.crossroads.junctions.length, 8);
  const west = opening('crossroads', 'vain', [7, lock(12)]);
  const south = opening('crossroads', 'vain', [7, lock(6)]);
  assert.deepEqual({...west.s, lock: 6}, south.s);
  assert.deepEqual(west.path, [6]);
  assert.deepEqual(south.path, [12]);
  assert.match(west.quote, /B2/);
  assert.match(south.quote, /C3/);
  assert.deepEqual([west.day, south.day], [11, null]);
});
