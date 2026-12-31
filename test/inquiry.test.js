import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState, forecast, legal, simulateAction, personalities} from '../src/engine.js';
import {migrate, newCampaign, validCampaign} from '../src/campaign.js';
import {investigate, victorySearch} from '../src/inquiry.js';
import {recordedStates, recordVictory, restoreDraft, seal} from '../src/record.js';
import {solve} from '../tools/solver.js';

const roundTrip = data => JSON.parse(JSON.stringify(data));
const step = to => ({type: 'step', to});
const lock = to => ({type: 'lock', to});
const end = {type: 'end'};

// Drive the same editable stack and save boundary as the UI. A bar passes
// command, a number is a square, and a final player result is confirmed.
function play(run, line) {
  let draft = restoreDraft(run);
  for (const item of line) {
    const action = item === '|' ? end : Number.isInteger(item) ? step(item) : item;
    const s = draft.at(-1);
    assert.ok(legal(s, action), JSON.stringify({s, action}));
    if (action.type === 'end') {
      run = seal(run, draft, forecast(s));
      draft = [run.army];
    } else {
      draft.push(simulateAction(s, action));
    }
  }
  if (draft.length === 1) return run;
  assert.notEqual(draft.at(-1).status, 'playing');
  return seal(run, draft, null);
}

function finish(run) {
  while (run.army.status === 'playing') run = play(run, ['|']);
  assert.equal(run.army.status, 'lost');
  return roundTrip(run);
}

function checkRecovery(run) {
  const old = roundTrip(run);
  const report = investigate(run);
  assert.deepEqual(run, old);
  assert.ok(report && !report.unrecorded);
  const {index, before, after, order, alternatives, comparisons, retry} = report;
  const states = recordedStates(run);
  assert.deepEqual(states[index], before);
  assert.deepEqual(simulateAction(before, order), after);
  let best = after.score;
  const result = solve({start: after, onTransition({child}) {
    best = Math.max(best, child.score);
  }});
  assert.equal(result.winnable, false);
  assert.equal(report.mostAllies, best / 3);
  assert.ok(validCampaign(retry));
  assert.deepEqual(restoreDraft(roundTrip(retry)).at(-1), before);
  assert.deepEqual([...retry.orders, ...retry.checkpoint], run.orders.slice(0, index));
  assert.ok(retry.journal.every(entry => entry.day < before.turn));
  assert.ok(alternatives.every(a => legal(before, a.order)));
  assert.ok(alternatives.some(a => a.day !== null));
  assert.deepEqual(comparisons.map(c => c.start.personality), personalities);
  for (const {start, orders} of comparisons) {
    assert.deepEqual(orders, forecast(start));
    const shared = report.handover < 0 ? before : states[report.handover];
    assert.deepEqual(start, {...shared, personality: start.personality});
  }
  return report;
}

test('a surviving army can lose its last chance eleven days before the defeat', () => {
  const run = finish(newCampaign('coward'));
  assert.equal(run.army.turn, 12);
  assert.equal(run.army.hp, 6);
  const report = checkRecovery(run);
  const {before, index, order, after, number, alternatives, comparisons} = report;
  assert.equal(index, 0);
  assert.equal(number, 1);
  assert.equal(before.turn, 1);
  assert.deepEqual(order, end);
  assert.equal(after.turn, 3);
  assert.equal(after.status, 'playing');
  assert.equal(report.mostAllies, 3);
  assert.deepEqual(alternatives.map(({order, day}) => [order, day]), [
    [step(7), 9], [step(11), 9], [step(13), 9], [step(17), 9],
    [lock(7), null], [lock(11), null], [lock(13), null], [lock(17), null]
  ]);
  assert.deepEqual(comparisons.map(c => c.day), [null, null, null, 11]);
  assert.deepEqual(comparisons.map(c => c.orders.path), [[7, 2, 1], [7, 2, 1], [], [7, 2]]);
  assert.equal(comparisons[2].orders.supplies.hold, 5);
  assert.equal(comparisons[3].orders.supplies.march, 2);
});

test('an immediate sack is attributed to the handover, never to an automatic step', () => {
  const run = play(newCampaign('greedy'), ['|']);
  const {before, order, after, retry} = checkRecovery(run);
  assert.equal(before.turn, 1);
  assert.deepEqual(order, end);
  assert.equal(after.turn, 2);
  assert.equal(after.status, 'lost');
  assert.deepEqual(retry.journal, []);
  assert.deepEqual(retry.checkpoint, []);
});

const opening = [11, 10, 5, 10, 15, 20, 21, 22, 23, '|'];

test('a fatal player march permits a comparison at the unmade handover', () => {
  const run = play(newCampaign(), [...opening, 19, 24]);
  assert.equal(run.army.hp, 0);
  const {number, before, order, after, alternatives, handover} = checkRecovery(run);
  assert.equal(before.turn, 3);
  assert.equal(number, 2);
  assert.equal(before.hp, 2);
  assert.deepEqual(order, step(24));
  assert.equal(after.status, 'lost');
  assert.equal(handover, -1);
  assert.deepEqual(alternatives.filter(a => a.day !== null).map(a => a.order), [step(14)]);
});

test('the very order that closed the road is found despite further orders before handover', () => {
  const run = finish(play(newCampaign('glory', 'pass'), ['|', 4, 9, lock(4), 8, '|']));
  const report = checkRecovery(run);
  assert.deepEqual(report.order, lock(4));
  assert.equal(report.before.turn, 3);
  assert.equal(report.before.p, 9);
  assert.equal(report.after.status, 'playing');
  assert.equal(report.number, 3);
  assert.equal(report.handover, report.index + 2);
  assert.equal(report.comparisons[0].start.p, 8);
  assert.equal(report.comparisons[0].start.lock, 4);
  assert.deepEqual(report.retry.checkpoint, [step(4), step(9)]);
  assert.deepEqual(report.retry.journal, run.journal.slice(0, 2));
  assert.equal(restoreDraft(report.retry).length, 3);
});

test('a late march can be replayed after reload, corrected, and won with the same colleague', () => {
  const run = finish(play(newCampaign('coward'), [7, 2, 3, 2, 1, 0, 5, 10, 15, '|', '|', 13, 14, '|', 14, 13, '|']));
  const {order, before, after, number, alternatives, retry} = checkRecovery(run);
  assert.equal(before.turn, 7);
  assert.equal(number, 2);
  assert.equal(before.p, 14);
  assert.deepEqual(order, step(13));
  assert.equal(after.status, 'playing');
  assert.deepEqual(alternatives.map(a => [a.order, a.day]), [[step(9), 9], [step(19), 11], [end, null]]);
  const {winningLine} = solve({start: before});
  assert.deepEqual(winningLine[0], step(9));
  const won = play(roundTrip(retry), winningLine);
  assert.equal(won.army.status, 'won');
  assert.equal(won.army.turn, 9);
  assert.equal(won.army.personality, 'coward');
  assert.deepEqual(won.journal.map(e => e.day), [1,2,3,4,5,6,7,8,9]);
  assert.deepEqual(recordedStates(won).at(-1), won.army);
  assert.equal(investigate(won), null);
  assert.equal(won.checkpoint, undefined);
});

test('the final garrison can strand the army with only two allies and no more supplies', () => {
  const run = play(newCampaign('glory', 'frontier'), [
    lock(7), 17, 22, 21, 20, 21, '|', 17, 22, '|', lock(16), '|', '|', 1, '|', lock(1), '|'
  ]);
  const report = checkRecovery(run);
  assert.equal(report.before.turn, 11);
  assert.equal(report.mostAllies, 2);
  assert.deepEqual(report.order, lock(1));
  assert.equal(report.after.energy, 0);
  assert.equal(report.alternatives[0].day, 11);
  assert.ok(report.alternatives.some(a => a.order.type === 'end' && a.day === null));
});

test('reusing a position never extends the season or rules out an earlier start', () => {
  const earliest = victorySearch();
  const start = initialState('coward');
  assert.equal(earliest({...start, turn: 11}), null);
  assert.equal(earliest(start), 9);
  assert.equal(earliest({...start, turn: 3}), 11);
  assert.equal(earliest({...start, turn: 5}), null);
  assert.equal(earliest(initialState('glory')), 7);
  assert.equal(earliest(initialState('glory', 'pass')), 11);
});

test('a replay can itself end in an inquiry on a different map', () => {
  const run = finish(play(newCampaign('glory', 'pass'), ['|', 4, 3, '|']));
  const first = checkRecovery(run);
  assert.deepEqual(first.order, step(3));
  assert.equal(first.before.region, 'pass');
  assert.deepEqual(first.retry.checkpoint, [step(4)]);
  const second = checkRecovery(finish(play(roundTrip(first.retry), ['|'])));
  assert.deepEqual(second.order, end);
  assert.deepEqual(first.before, second.before);
  assert.equal(second.alternatives[0].day, 11);
  const win = play(second.retry, solve({start: second.before}).winningLine);
  assert.equal(win.army.status, 'won');
  assert.equal(win.army.region, 'pass');
});

test('only confirmed orders are recorded and only a confirmed defeat is investigable', () => {
  const run = newCampaign('greedy', 'granaries');
  const draft = [run.army];
  draft.push(simulateAction(draft.at(-1), step(7)));
  draft.pop();
  const saved = seal(run, draft, forecast(run.army));
  assert.deepEqual(saved.orders, [end]);
  assert.equal(investigate(run), null);
  assert.deepEqual(run.orders, []);
  assert.deepEqual(recordedStates(saved).at(-1), saved.army);
  const live = play(newCampaign(), opening);
  assert.equal(investigate(live), null);
  assert.deepEqual(restoreDraft({...live, checkpoint: [end]}), [live.army]);
  assert.deepEqual(restoreDraft({...live, checkpoint: [step(42)]}), [live.army]);
});

test('version 3 resumes in the Heartland and preserves dispatches across inquiry and replay', () => {
  const known = play(newCampaign(), opening);
  const army = {...known.army};
  delete army.region;
  const old = migrate({version: 3, state: {army, journal: known.journal}});
  assert.equal(old.army.region, 'heartland');
  assert.equal(old.orders, undefined);
  const run = play(old, [19, 24]);
  const report = checkRecovery(run);
  assert.deepEqual(report.retry.anchor, known.army);
  assert.deepEqual(report.retry.journal, known.journal);
  assert.deepEqual(report.retry.orders, []);
  const other = migrate({version: 3, state: {army: {...army, personality: 'vain'}, journal: []}});
  assert.equal(other.army.personality, 'vain');
  assert.equal(other.army.region, 'heartland');
});

test('an earlier loss of viability or missing history is never blamed on a guessed order', () => {
  const known = play(newCampaign('coward'), ['|']);
  const imported = migrate({version: 3, state: known});
  assert.deepEqual(investigate(finish(imported)), {unrecorded: true});
  const lost = finish(known);
  assert.deepEqual(investigate(migrate({version: 3, state: lost})), {unrecorded: true});
  assert.equal(recordedStates({...lost, orders: [step(99)]}), null);
  assert.equal(recordedStates({...lost, orders: [end]}), null);
  assert.equal(recordedStates({...lost, anchor: initialState('coward', 'pass')}), null);
  assert.equal(validCampaign({...lost, army: {...lost.army, region: 'unknown'}}), false);
});

test('records retain the fastest confirmed day independently for each region and consul', () => {
  const won = {...initialState('vain', 'pass'), status: 'won', turn: 11};
  let records = recordVictory({}, won);
  assert.deepEqual(records, {'pass/vain': 11});
  records = recordVictory(records, {...won, turn: 9});
  records = recordVictory(records, {...won, region: 'heartland', turn: 7});
  records = recordVictory(records, {...won, personality: 'glory'});
  assert.deepEqual(records, {'pass/vain': 9, 'heartland/vain': 7, 'pass/glory': 11});
  assert.equal(recordVictory(records, won), records);
  assert.equal(recordVictory(records, initialState()), records);
  assert.equal(recordVictory(records, {...won, status: 'lost', turn: 3}), records);
});
