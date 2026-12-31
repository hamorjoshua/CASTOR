import {forecast, isTransfer, legal, neighbors, personalities, retain, simulateAction, transferDay} from './engine.js';
import {geography, regions} from './geography.js';
import {recordedStates, rewind} from './record.js';

const lastCommand = 11;

function* options(s, marchOnly = false) {
  if (s.energy) {
    for (const to of neighbors(s.p, s)) {
      if (to === s.lock) continue;
      yield {type: 'step', to};
      if (!marchOnly && s.energy >= 2 && s.lock === null) {
        const garrison = {type: 'lock', to};
        if (legal(s, garrison)) yield garrison;
      }
    }
  }
  if (!marchOnly) yield {type: 'end'};
}

// Pack the live army into an integer instead of allocating a string for
// every edge. The four remaining-town bits determine the score. Enemy
// camps are fixed until a sack, which is terminal and never cached. Both
// appointments AND the exact day matter, even for an identical army.
function positionKey(s) {
  const {towns} = geography(s);
  let key = regions.indexOf(s.region) * personalities.length + personalities.indexOf(s.personality);
  key = key * (personalities.length + 1) + personalities.indexOf(s.successor) + 1;
  key = key * 12 + s.turn - 1;
  key = (key * 25 + s.p) * 26 + (s.lock ?? 25);
  key = (key * 7 + s.energy) * 7 + s.hp;
  for (const cooldown of s.cd) key = key * 3 + cooldown;
  let goals = 0;
  for (const p of s.goals) goals |= 1 << towns.indexOf(p);
  return key * 16 + goals;
}

// Search from any position, including one a different consul would never
// have reached from day one. Every order either advances the day or consumes
// supplies. Each depot can replenish the army only once within that day, so
// no position can recur along a single path. Cache only while this case is open.
export function victorySearch() {
  const memo = new Map();
  return function earliest(s) {
    if (s.status === 'won') return s.turn;
    if (s.status === 'lost' || (s.turn === lastCommand && !s.energy)) return null;
    const key = positionKey(s);
    if (memo.has(key)) return memo.get(key);

    // On the last day a handover loses and a garrison can only remove
    // supplies and roads. Still list both in the inquiry's alternatives.
    let best = null;
    for (const order of options(s, s.turn === lastCommand)) {
      const day = earliest(simulateAction(s, order));
      if (day !== null && (best === null || day < best)) best = day;
      if (best === s.turn) break;
    }
    memo.set(key, best);
    return best;
  };
}

// The decisive order is already proved unwinnable. Show how close the
// surviving army could still get. Three allies is therefore an upper bound.
function mostAllies(start) {
  const visited = new Set();
  let best = start.score / 3;
  function visit(s) {
    best = Math.max(best, s.score / 3);
    if (best === 3 || s.status !== 'playing') return;
    const key = positionKey(s);
    if (visited.has(key)) return;
    visited.add(key);
    for (const order of options(s, s.turn === lastCommand)) {
      visit(simulateAction(s, order));
      if (best === 3) break;
    }
  }
  visit(start);
  return best;
}

// Compare the same orders up to the decisive choice or the day-five
// handover, whichever came first. Beyond that point armies may be on
// different squares. Never "keep" the original by giving him a position
// only the successor reached, or silently skip an order he cannot follow.
function reviewSuccession(actions, states, index, earliest) {
  const transfer = actions.findIndex((a, i) => a.type === 'end' && isTransfer(states[i]));
  const point = transfer < 0 ? index : Math.min(index, transfer);
  const baseline = retain(states[point]);
  let held = simulateAction(baseline, actions[point]);
  const retainedDay = earliest(held);
  const scheduledDay = earliest(states[point + 1]);
  const opening = actions.findIndex(a => a.type === 'end');
  const first = opening >= 0 && states[opening].turn === 1 ? {
    scheduledDay: earliest(states[opening + 1]), retainedDay: earliest(retain(states[opening + 1]))
  } : null;
  const review = {point, transfer, scheduledDay, retainedDay, first};
  for (let i = point + 1; i < actions.length && held.status === 'playing'; i++) {
    const order = actions[i];
    if (!legal(held, order)) return {...review, held, heldDay: earliest(held), unavailable: order};
    held = simulateAction(held, order);
  }
  return {...review, held, heldDay: earliest(held)};
}

export function investigate(campaign) {
  if (campaign.army.status !== 'lost') return null;
  const states = recordedStates(campaign);
  if (!states) return {unrecorded: true};
  const earliest = victorySearch();
  // Once no continuation can win, no descendant can recover. Work back from
  // the defeat to the last winnable position, including within-day drafts.
  let index = states.length - 2;
  while (index >= 0 && earliest(states[index]) === null) index--;
  if (index < 0) return {unrecorded: true};

  const before = states[index], order = campaign.orders[index], after = states[index + 1];
  const alternatives = [];
  for (const option of options(before)) {
    if (option.type === order.type && option.to === order.to) continue;
    const next = simulateAction(before, option);
    alternatives.push({order: option, next, day: earliest(next)});
  }
  alternatives.sort((a, b) => (a.day ?? Infinity) - (b.day ?? Infinity));

  // Compare colleagues on the exact army handed over that day. If a fatal
  // player march ended the campaign, compare handing over instead of marching.
  const handover = campaign.orders.findIndex((a, i) => i >= index && a.type === 'end');
  const shared = handover < 0 ? before : states[handover];
  const comparisons = personalities.map(personality => {
    // Compare the current term only. An appointment still in the future
    // remains binding even when another consul holds the first term.
    const start = {...retain(shared), personality};
    if (shared.successor && shared.turn + 1 < transferDay && personality !== shared.successor) {
      start.successor = shared.successor;
    }
    const orders = forecast(start);
    return {start, orders, day: earliest(orders.state)};
  });
  const retry = rewind(campaign, states, index);
  const succession = before.successor ? reviewSuccession(campaign.orders, states, index, earliest) : null;
  return {
    index, before, order, after, mostAllies: mostAllies(after), alternatives, comparisons, handover,
    number: retry.checkpoint.length + 1, retry, succession
  };
}
