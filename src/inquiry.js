import {forecast, legal, neighbors, personalities, simulateAction} from './engine.js';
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
// camps are fixed until a sack, which is terminal and never cached.
function positionKey(s) {
  const {towns} = geography(s);
  let key = regions.indexOf(s.region) * personalities.length + personalities.indexOf(s.personality);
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
    // The calendar only limits the remaining time. An identical army can
    // repeat a winning line in the same number of days. A failed search
    // rules out later starts, but an earlier start deserves a fresh search.
    const key = positionKey(s);
    const cached = memo.get(key);
    if (cached?.days !== undefined) {
      const day = s.turn + cached.days;
      return day <= lastCommand ? day : null;
    }
    if (cached?.failsFrom <= s.turn) return null;

    // On the last day a handover loses and a garrison can only remove
    // supplies and roads. Still list both in the inquiry's alternatives.
    let best = null;
    for (const order of options(s, s.turn === lastCommand)) {
      const day = earliest(simulateAction(s, order));
      if (day !== null && (best === null || day < best)) best = day;
      if (best === s.turn) break;
    }
    memo.set(key, best === null ? {failsFrom: s.turn} : {days: best - s.turn});
    return best;
  };
}

// The decisive order is already proved unwinnable. Show how close the
// surviving army could still get. Three allies is therefore a tight upper
// bound, and an earlier visit to the same position covers every later one.
function mostAllies(start) {
  const visited = new Map();
  let best = start.score / 3;
  function visit(s) {
    best = Math.max(best, s.score / 3);
    if (best === 3 || s.status !== 'playing') return;
    const key = positionKey(s);
    if (visited.get(key) <= s.turn) return;
    visited.set(key, s.turn);
    for (const order of options(s, s.turn === lastCommand)) {
      visit(simulateAction(s, order));
      if (best === 3) break;
    }
  }
  visit(start);
  return best;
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
    const start = {...shared, personality};
    const orders = forecast(start);
    return {start, orders, day: earliest(orders.state)};
  });
  const retry = rewind(campaign, states, index);
  return {
    index, before, order, after, mostAllies: mostAllies(after), alternatives, comparisons, handover,
    number: retry.checkpoint.length + 1, retry
  };
}
