import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, simulateAction, forecast} from '../src/engine.js';
import {coord, terrain, stores, warning, outcome, dispatches, migrate} from '../src/campaign.js';
import {map} from '../src/map.js';

test('orders name the exact destination, including a sack that ends the march', () => {
  const s = initialState();
  const {path, state} = forecast(s);
  const board = map(s, 'step', path);
  assert.equal(coord(path.at(-1)), 'B1');
  assert.match(board, /Velora \(B1\), town, Vellor’s destination/);
  assert.match(board, /points="250,250 250,150 250,50 177,50"/);
  assert.match(warning(s, state), /Velora.*defeat/);
  assert.match(outcome(state), /Velora was sacked/);
  assert.equal(terrain(state, 1), 'stronghold');
});

test('a garrison diverts Vellor through a depot and both days enter the record', () => {
  const start = initialState();
  const s = simulateAction(start, {type: 'lock', to: 7});
  const orders = forecast(s);
  assert.equal(terrain(s, 7), 'palisade');
  assert.deepEqual(orders.path.map(coord), ['B3', 'A3', 'A2', 'A1']);
  assert.deepEqual(orders.state, simulateAction(s, {type: 'end'}));
  assert.match(warning(s, orders.state), /2 strength/);
  assert.equal(stores(s, orders.path), '2 in camp + 1 forage + depot');
  const journal = dispatches([start, s], orders);
  assert.deepEqual(journal.map(entry => entry.day), [1, 2]);
  assert.match(journal[0].text, /garrison.*C2/);
  assert.match(journal[1].text, /4 stages to A1/);
  assert.equal(terrain(orders.state, 7), 'plain');
  assert.match(map(orders.state, 'step', []), /A2, depot, restocking, 1 remaining/);
});

test('secured towns are visible, and only the final draft enters the journal', () => {
  const draft = [initialState()];
  for (const to of [7, 2, 1]) draft.push(simulateAction(draft.at(-1), {type: 'step', to}));
  const s = draft.at(-1);
  assert.equal(terrain(s, 1), 'ally');
  assert.match(dispatches(draft, forecast(s))[0].text, /Velora pledged allegiance/);
  draft.pop();
  assert.equal(terrain(draft.at(-1), 1), 'town');
  assert.doesNotMatch(dispatches(draft, forecast(draft.at(-1)))[0].text, /pledged allegiance/);
});

test('an assault in place shows no spurious march and warns of defeat', () => {
  const s = {...initialState(), p: 0, hp: 2};
  const orders = forecast(s);
  assert.doesNotMatch(map(s, 'step', orders.path), /class="route"/);
  assert.match(warning(s, orders.state), /army will fall/);
  assert.match(dispatches([s], orders)[1].text, /remained in place/);
});

test('the last handover warns about the season and a winning order needs no handover', () => {
  const s = {...initialState(), turn: 11, score: 9, goals: [23], p: 22, energy: 2};
  assert.match(warning(s, forecast(s).state), /season/);
  const won = simulateAction(s, {type: 'step', to: 23});
  const journal = dispatches([s, won], null);
  assert.equal(journal.length, 1);
  assert.match(journal[0].text, /All four towns/);
});

test('version 1 campaigns keep the exact engine state and start a fresh journal', () => {
  const state = simulateAction(initialState(), {type: 'end'});
  const restored = migrate({version: 1, state});
  assert.deepEqual(restored, {army: state, journal: []});
  assert.doesNotMatch(outcome(restored.army), /automaton|node|vessel/i);
  assert.equal(migrate({version: 0, state}), undefined);
});

test('a version 2 save preserves the campaign and dispatches under Vellor', () => {
  const army = simulateAction(initialState(), {type: 'lock', to: 7});
  delete army.personality;
  const journal = [{day: 1, text: 'The army held.'}];
  const restored = migrate({version: 2, state: {army, journal}});
  assert.deepEqual(restored.army, {...army, personality: 'glory'});
  assert.deepEqual(restored.journal, journal);
  assert.deepEqual(forecast(restored.army).path, [11, 10, 5, 0]);
  assert.equal(migrate({version: 2, state: {}}), undefined);
});
