import test from 'node:test';
import assert from 'node:assert/strict';
import {commander, forecast, initialState, isTransfer, legal, retain, simulateAction} from '../src/engine.js';
import {coord, intention, migrate, newCampaign, validCampaign, warning} from '../src/campaign.js';
import {campaignKey, checkpoint, recordVictory, recordedStates, restoreDraft, seal, validRecord} from '../src/record.js';
import {investigate, victorySearch} from '../src/inquiry.js';
import {solve} from '../tools/solver.js';
import {consuls} from '../src/consuls.js';
import {boards, featured} from '../src/geography.js';
import {dispatch, tablet, transfer} from '../src/appointments.js';
import {forecastPanel, routeReport} from '../src/orders.js';

const reopen = run => JSON.parse(JSON.stringify(run));
const squares = Array.from({length: 25}, (_, i) => coord(i));
const read = text => text.split(' ').map(token => token === '|' ? {type: 'end'} :
  {type: token.startsWith('#') ? 'lock' : 'step', to: squares.indexOf(token.slice(-2))});

// Model the UI at the actual save boundary, including unfinished day-five orders.
function issue(run, line) {
  let draft = restoreDraft(run);
  for (const action of typeof line === 'string' ? read(line) : line) {
    const s = draft.at(-1);
    assert.ok(legal(s, action), JSON.stringify({s, action}));
    if (action.type === 'end') {
      run = seal(run, draft, forecast(s));
      draft = [run.army];
    } else draft.push(simulateAction(s, action));
  }
  if (draft.length === 1) return run;
  return draft.at(-1).status === 'playing' ? checkpoint(run, draft) : seal(run, draft, null);
}

function defeat(run) {
  while (run.army.status === 'playing') run = issue(run, '|');
  assert.equal(run.army.status, 'lost');
  return reopen(run);
}

const heartland = () => newCampaign('coward', 'heartland', 'vain');
const north = 'C2 C1 D1 E1 E2 |';
const approach = 'D3 E3 E4 E3 E2 E1 D1 C1 B1 | |';
const pass = () => newCampaign('glory', 'pass', 'coward');
const crossing = 'D3 D2 E2 E1 E2 E3 | E5 D5 E5 E4 E3 D3 C3 B3 | B1 B2 A2 #B2';

for (const [region, first, successor, line, originalDay, scheduledDay] of [
  ['heartland', 'coward', 'vain', 'B3 #C3 |', null, 11],
  ['heartland', 'coward', 'vain', north, 11, null],
  ['crossroads', 'vain', 'glory', 'C4 |', null, 11],
  ['crossroads', 'vain', 'glory', 'C2 D2 |', 11, null]
]) {
  test(`${region} · ${line} reverses its prospects before the new consul arrives`, () => {
    const fixed = issue(newCampaign(first, region), line);
    const appointed = issue(newCampaign(first, region, successor), line);
    assert.equal(appointed.army.turn, 3);
    assert.deepEqual(retain(appointed.army), fixed.army);
    assert.deepEqual(fixed.journal, appointed.journal);
    const earliest = victorySearch();
    assert.equal(earliest(fixed.army), originalDay);
    assert.equal(earliest(appointed.army), scheduledDay);
    const {succession} = investigate(defeat(appointed));
    assert.deepEqual(succession.first, {scheduledDay, retainedDay: originalDay});
    const rescued = scheduledDay ? appointed : fixed;
    const {winningLine} = solve({start: rescued.army});
    const {army} = issue(rescued, winningLine);
    assert.equal(army.status, 'won');
    assert.equal(army.turn, 11);
  });
}

test('one inquiry cache separates identical armies across days, appointments and lookup orders', () => {
  const days = [1, 3, 5, 7, 9, 11];
  const army = heartland().army;
  const checks = days.flatMap((turn, i) => [
    [{...army, turn}, [9, 11, 11, null, null, null][i]],
    [{...retain(army), turn}, [9, 11, null, null, null, null][i]]
  ]);
  for (const sequence of [checks, [...checks].reverse()]) {
    const earliest = victorySearch();
    for (const [position, expected] of sequence) assert.equal(earliest(position), expected);
  }
});

test('day five reopens exactly with a garrison, losses and spent depots, then seals once', () => {
  const run = reopen(issue(pass(), crossing));
  const draft = restoreDraft(run), s = draft.at(-1);
  assert.equal(isTransfer(s), true);
  assert.equal(s.lock, 6);
  assert.ok(s.hp < 6 && s.cd.some(Boolean));
  assert.equal(s.score, 9);
  assert.equal(commander(s), 'coward');
  assert.equal(commander(s, 4), 'glory');
  assert.equal(run.journal.length, 4);
  assert.deepEqual(run.checkpoint, read('B1 B2 A2 #B2'));
  assert.deepEqual(restoreDraft(reopen(checkpoint(run, draft.slice(0, -1)))), draft.slice(0, -1));
  const hypothetical = forecast(retain(s));
  const expected = forecast(s);
  assert.notDeepEqual(hypothetical.path, expected.path);
  const after = reopen(issue(run, '|'));
  assert.deepEqual(after.army, expected.state);
  assert.equal(after.army.turn, 7);
  assert.equal(after.army.lock, null);
  assert.equal(after.army.score, s.score);
  assert.equal(after.army.hp, s.hp);
  assert.deepEqual(after.army.goals, s.goals);
  assert.deepEqual(after.army.cd, s.cd.map(n => Math.max(0, n - 1)));
  assert.equal(after.checkpoint, undefined);
  assert.deepEqual(recordedStates(after).at(-2), s);
  assert.match(after.journal.at(-1).text, /Vellor surrendered the standard to Consul Cavor/);
  const won = issue(after, 'A4 A5');
  assert.equal(won.army.status, 'won');
  assert.equal(won.army.turn, 7);
  assert.deepEqual(recordedStates(won).at(-1), won.army);
});

test('early victory needs no ceremonial handover, and records are per appointment', () => {
  const run = newCampaign('greedy', 'heartland', 'coward');
  const won = issue(run, 'D3 E3 E4 E3 E2 E1 D1 C1 B1 | | A2 A3 A4 A5 B5 C5 D5');
  assert.equal(won.army.status, 'won');
  assert.equal(won.army.turn, 5);
  assert.equal(isTransfer(won.army), false);
  assert.equal(commander(won.army), 'greedy');
  assert.equal(won.journal.length, 5);
  assert.doesNotMatch(JSON.stringify(won.journal), /surrendered/);
  assert.deepEqual(recordedStates(won).at(-1), won.army);
  const records = {'heartland/greedy': 7, 'heartland/coward/greedy': 9};
  const best = recordVictory(records, won.army);
  assert.deepEqual(best, {...records, 'heartland/greedy/coward': 5});
  assert.ok(Object.entries(best).every(([key, day]) => validRecord(key, day)));
  assert.ok(!validRecord('heartland/greedy/greedy', 5));
  assert.ok(!validRecord('heartland/greedy/coward/extra', 5));
  assert.ok(!validRecord('heartland/greedy/', 5));
});

test('a fourth-edition save retains even its old anchor, record and editable checkpoint', () => {
  const old = newCampaign('coward', 'peninsula');
  const imported = {...old, anchor: old.army, checkpoint: read('D3')};
  const run = issue(imported, 'E3 | D3');
  assert.deepEqual(migrate(reopen({version: 4, state: run})), run);
  assert.equal(campaignKey(run.army), 'peninsula/coward');
  assert.equal(restoreDraft(run).length, 2);
  assert.ok(recordedStates(run));
  assert.equal(migrate({version: 4, state: heartland()}), undefined);
  for (const successor of ['coward', 'unknown', null]) {
    assert.throws(() => initialState('coward', 'pass', successor));
    assert.ok(!validCampaign({...run, army: {...run.army, successor}}));
  }
  assert.equal(recordedStates({...run, army: {...run.army, successor: 'glory'}}), null);
});

for (const [when, day, line] of [
  ['before', 1, north],
  ['at', 5, approach + ' |'],
  ['after', 7, approach + ' C4 C5 | |']
]) {
  test(`an inquiry ${when} the transfer restores the last viable army and can win`, () => {
    const run = defeat(issue(heartland(), line));
    const report = investigate(run);
    const {before, order, comparisons, alternatives, retry, succession} = report;
    assert.equal(before.turn, day);
    const s = restoreDraft(reopen(retry)).at(-1);
    assert.deepEqual(s, before);
    assert.equal(s.successor, 'vain');
    assert.equal(s.personality, 'coward');
    const actual = comparisons.find(c => c.start.personality === commander(s));
    const shared = recordedStates(run)[report.handover];
    assert.deepEqual(actual.orders.path, forecast(shared).path);
    assert.equal(actual.day, null);
    assert.ok(alternatives.some(a => a.day !== null));
    if (day < 5) {
      assert.equal(succession.retainedDay, 11);
      assert.equal(succession.scheduledDay, null);
      assert.equal(actual.start.successor, 'vain');
    } else {
      assert.equal(order.type, 'end');
      assert.equal(actual.start.successor, undefined);
      assert.equal(succession.point, succession.transfer);
      assert.equal(succession.scheduledDay !== null, day > 5);
    }
    const won = issue(reopen(retry), solve({start: s}).winningLine);
    assert.equal(won.army.status, 'won');
    assert.equal(campaignKey(won.army), 'heartland/coward/vain');
    assert.equal(won.journal.filter(e => e.day === 6).length, 1);
    assert.deepEqual(recordedStates(won).at(-1), won.army);
  });
}

test('each featured briefing lists the appointed pair and leaves the live map to the correct commander', () => {
  assert.deepEqual(Object.values(boards).map(b => b.appointment), [
    ['coward', 'vain'], ['glory', 'coward'], ['vain', 'greedy'],
    ['greedy', 'glory'], ['vain', 'glory'], ['vain', 'glory']
  ]);
  for (const {id, appointment: [first, successor]} of Object.values(boards)) {
    const army = initialState(first, id, successor);
    for (const turn of [1, 3, 5, 7, 9, 11]) {
      const s = {...army, turn};
      const orders = forecast(s);
      const panel = forecastPanel(s, orders);
      const actual = turn < 5 ? first : successor;
      assert.ok(panel.includes(consuls[actual].name + '’s orders'));
      assert.ok(panel.includes(intention(s, orders)));
      assert.ok(panel.includes(warning(s, orders.state)));
      assert.equal(panel.includes(' dismissed'), turn > 5);
      for (const view of [panel, dispatch(s)]) {
        for (const id of [first, successor]) assert.ok(view.includes('art portrait ' + id));
        assert.match(view, /Days 2 &amp; 4/);
        assert.match(view, /Days 6, 8, 10, 12/);
        assert.doesNotMatch(view, /earliest|last chance|impossible|winning continuation|undefined|NaN/i);
      }
      if (turn === 5) {
        const ceremony = tablet(s, {transferring: true}) + transfer(s);
        assert.ok(ceremony.includes(consuls[successor].name));
        assert.ok(ceremony.includes(first + ' dismissed'));
        assert.ok(ceremony.includes(successor + ' advance'));
        const held = retain(s);
        const comparison = routeReport(held, forecast(held), false) + routeReport(s, orders, true);
        assert.ok(comparison.includes(intention(held, forecast(held))));
        assert.ok(comparison.includes(intention(s, orders)));
        assert.doesNotMatch(comparison, /<button|earliest|impossible|winning continuation/);
        assert.deepEqual(simulateAction(s, {type: 'end'}), orders.state);
      }
    }
  }
});

test('an immediate day-six defeat is attributed to the successor and can be undone at that handover', () => {
  const line = 'C2 C1 B1 A1 A2 A1 B1 C1 | E3 E4 E5 | E3 |';
  const lost = issue(newCampaign('greedy', 'peninsula', 'glory'), line);
  assert.equal(lost.army.turn, 6);
  assert.equal(lost.army.status, 'lost');
  assert.equal(commander(lost.army), 'glory');
  const {index, before, succession, retry, comparisons} = investigate(lost);
  assert.equal(index, succession.transfer);
  assert.equal(index, lost.orders.length - 1);
  assert.equal(succession.scheduledDay, null);
  assert.equal(succession.retainedDay, 7);
  assert.equal(succession.heldDay, 7);
  assert.equal(succession.held.status, 'playing');
  assert.deepEqual(comparisons.find(c => c.start.personality === 'glory').orders.path, [9]);
  assert.ok(isTransfer(restoreDraft(reopen(retry)).at(-1)));
  const recovered = issue(retry, solve({start: before}).winningLine);
  assert.equal(recovered.army.status, 'won');
  assert.equal(recovered.army.successor, 'glory');
});

test('the retention comparison stops when a later order cannot be followed from the other road', () => {
  const lost = issue(newCampaign('vain', 'crossroads', 'glory'), 'B3 B4 A4 A5 B5 B4 | B1 C1 | C3 | D4 |');
  const {before, succession, retry} = investigate(lost);
  assert.equal(before.turn, 7);
  assert.equal(before.p, 18);
  assert.equal(succession.scheduledDay, 7);
  assert.equal(succession.retainedDay, 11);
  assert.equal(coord(succession.held.p), 'C2');
  assert.deepEqual(succession.unavailable, read('D4')[0]);
  assert.ok(!legal(succession.held, succession.unavailable));
  const recovered = issue(reopen(retry), 'E4');
  assert.equal(recovered.army.status, 'won');
  assert.equal(recovered.army.turn, 7);
});

test('featured exercises offer distinct legal day-one drafts without ending the campaign', () => {
  for (const {id, appointment: [first, successor], exercise} of Object.values(boards)) {
    const army = initialState(first, id, successor);
    assert.equal(featured(army), true);
    assert.equal(featured(retain(army)), false);
    assert.equal(featured(initialState(successor, id, first)), false);
    const plans = exercise.drafts.map(draft => {
      let s = army;
      for (const action of read(draft.join(' '))) {
        assert.equal(s.turn, 1);
        assert.ok(legal(s, action));
        s = simulateAction(s, action);
      }
      const orders = forecast(s);
      assert.equal(orders.state.status, 'playing');
      assert.equal(orders.state.turn, 3);
      return orders.path;
    });
    assert.notDeepEqual(plans[0], plans[1]);
  }
});
