import {geography, heartland, regions} from './geography.js';

// Retain the original board exports for callers studying the Heartland.
export const {towns: goals, depots: chargers, camps: corners, mountains: walls} = geography();
export const original = 'glory';
export const transferDay = 6;

// The appointments never change. A live position describes the player's
// draft, so the next order of march belongs to the following day. A terminal
// position instead names the consul who actually held office at the time.
export function commander(s, day = s.status === 'playing' ? s.turn + 1 : s.turn) {
  return s.successor && day >= transferDay ? s.successor : s.personality ?? original;
}
export const isTransfer = s => !!s.successor && s.status === 'playing' && s.turn + 1 === transferDay;

export function validAppointment(first, successor) {
  return personalities.includes(first) &&
    (successor === undefined || (personalities.includes(successor) && successor !== first));
}

// A counterfactual uses the same army, including any current garrison.
export function retain({successor, ...army}) {
  return army;
}

export function initialState(personality = original, region = heartland, successor) {
  if (!personalities.includes(personality)) throw new RangeError('Unknown co-consul');
  if (!validAppointment(personality, successor)) throw new RangeError('Choose a different successor');
  if (!regions.includes(region)) throw new RangeError('Unknown region');
  const {towns, camps} = geography({region});
  // Start of turn one includes its +2 recharge.
  const s = {turn:1, p:12, energy:4, score:0, hp:6, goals:[...towns], scars:[...camps], cd:[0,0,0,0], lock:null, status:'playing', note:'', personality, region};
  if (successor) s.successor = successor;
  return s;
}
export function neighbors(p, s) {
  return geography(s).roads[p];
}
function copy(s) {
  return {...s, goals: [...s.goals], scars: [...s.scars], cd: [...s.cd]};
}
export function legal(s,a) {
  if (s.status !== 'playing') return false;
  if (a.type === 'end') return true;
  if (!neighbors(s.p, s).includes(a.to) || a.to === s.lock) return false;
  if (a.type === 'step') return s.energy >= 1;
  return a.type === 'lock' && s.energy >= 2 && s.lock === null &&
    !s.goals.includes(a.to) && !s.scars.includes(a.to) && !geography(s).depots.includes(a.to);
}
function enter(s,auto) {
  if (s.goals.includes(s.p)) {
    s.goals = s.goals.filter(p => p !== s.p);
    if (auto) s.scars.push(s.p);
    else {
      s.score += 3;
      if (s.score === 12) { s.status = 'won'; s.note = 'All four score nodes collected.'; }
    }
  } else if (s.scars.includes(s.p)) {
    s.hp = Math.max(0,s.hp-2);
    if (auto) s.energy = 0;
    if (!s.hp) { s.status = 'lost'; s.note = 'Vessel integrity reached zero.'; }
  } else {
    const i = geography(s).depots.indexOf(s.p);
    if (i !== -1 && !s.cd[i]) { s.energy = Math.min(6,s.energy+(auto?2:3)); s.cd[i] = 2; }
  }
}
// The same roads recur across many supply balances and days. Only the map,
// origin and closed squares affect this breadth-first search. Keep the cached
// paths private and copy the actual visits into each new forecast.
const roadTables = new WeakMap();
function routesFrom(s, avoid) {
  const board = geography(s);
  if (!roadTables.has(board)) roadTables.set(board, new Map());
  const tables = roadTables.get(board);
  const key = [s.p, s.lock, ...avoid].join(',');
  if (tables.has(key)) return tables.get(key);
  const routes = [], queue = [s.p];
  routes[s.p] = [];
  for (let i=0; i<queue.length; i++) {
    const p = queue[i];
    for (const q of board.roads[p]) {
      if (q === s.lock || routes[q] || avoid.includes(q)) continue;
      routes[q] = [...routes[p], q];
      queue.push(q);
    }
  }
  tables.set(key, routes);
  return routes;
}

function roads(s, avoid = []) {
  const routes = routesFrom(s, avoid);
  return (targets, motive, priority = () => 0) => {
    const [target] = targets.filter(p => routes[p])
      .sort((a,b) => priority(b) - priority(a) || routes[a].length - routes[b].length || a - b);
    if (target != null) return {target, motive, route: routes[target]};
  };
}

// A policy chooses destinations, never the cost or result of a march.
// A follow-up is chosen only if the army actually reaches the first target.
function glory(s) {
  return roads(s)(s.scars, 'battle');
}

function greedy(s, inCamp) {
  // No profit beyond a camp that would stop the march. With only forage
  // to spend, he insists on an immediate return on that first step.
  const nearest = roads(s, s.scars);
  const forageOnly = inCamp === 0;
  if (inCamp <= 2) {
    const ready = geography(s).depots.filter((p, i) => !s.cd[i] && p !== s.p);
    const depot = nearest(ready, 'provisions');
    if (depot && (!forageOnly || depot.route.length === 1)) {
      return {...depot, followUp: next => roads(next, next.scars)(next.goals, 'plunder')};
    }
  }
  const town = nearest(s.goals, 'plunder');
  if (forageOnly && town?.route.length !== 1) return {target: s.p, motive: 'wait', route: []};
  return town;
}

function coward(s) {
  const safe = roads(s, [...s.scars, ...s.goals]);
  const allies = geography(s).towns.filter(p => !s.goals.includes(p) && !s.scars.includes(p));
  const shelter = safe(allies, 'shelter');
  const retreat = safe([12], 'retreat');
  // Once wounded, he prefers the safety of the original camp.
  return s.hp < 6 ? retreat ?? shelter : shelter ?? retreat;
}

// Closing an approach changes a junction's prestige without moving it.
export const approaches = (s, p) => neighbors(p, s).filter(q => q !== s.lock).length;
export const spectators = (s, p) => neighbors(p, s).find(q => geography(s).towns.includes(q) && !s.goals.includes(q));

function vain(s) {
  const choose = roads(s);
  const venues = geography(s).junctions.filter(p => p !== s.p);
  const audience = venues.filter(p => spectators(s, p) != null);
  const visibility = p => approaches(s, p);
  return choose(audience, 'ovation', visibility) ?? choose(venues, 'display', visibility);
}

const policies = {glory, greedy, coward, vain};
export const personalities = Object.keys(policies);

export function forecast(state) {
  const s = copy(state);
  const path = [], aims = [];
  const supplies = {forage: 0, depots: 0, march: 0, assault: 0, hold: 0};
  const orders = {state: s, path, aims, supplies};
  if (s.status !== 'playing') return orders;
  s.turn++;
  supplies.forage = s.energy < 6 ? 1 : 0;
  s.energy += supplies.forage;

  let choose = policies[commander(state)];
  while (choose && s.energy) {
    const plan = choose(s, state.energy) ?? {target: s.p, motive: 'blocked', route: []};
    aims.push({target: plan.target, motive: plan.motive});
    if (!plan.route.length && plan.motive === 'battle') enter(s, true);
    for (const p of plan.route) {
      s.p = p;
      path.push(p);
      s.energy--;
      const before = s.energy;
      enter(s, true);
      supplies.depots += Math.max(0, s.energy - before);
      // A sacked town immediately becomes a camp. As in the original
      // campaign, any stores left fuel an assault there, not another step.
      if (s.energy && s.scars.includes(p)) enter(s, true);
      if (!s.energy) break;
    }
    choose = plan.followUp;
  }
  supplies.march = path.length;
  supplies.hold = s.energy;
  supplies.assault = state.energy + supplies.forage + supplies.depots - supplies.march - supplies.hold;
  s.energy = 0; // The army consumes any balance where it halts.
  s.cd = s.cd.map(x => Math.max(0,x-1));
  if (s.status === 'playing') {
    if (s.score+s.goals.length*3<12) { s.status = 'lost'; s.note = 'The automaton corrupted a score node.'; }
    else if (s.turn === 12) { s.status = 'lost'; s.note = 'Turn 12 ended before all four nodes were collected.'; }
    else { s.turn++; s.energy = Math.min(6,s.energy+2); s.lock = null; s.note = 'Control returned to you.'; }
  }
  return orders;
}
export function simulateAction(s,a) {
  if (!legal(s,a)) return s;
  if (a.type === 'end') return forecast(s).state;
  const next = copy(s);
  if (a.type === 'step') { next.energy--; next.p = a.to; enter(next,false); }
  else { next.energy -= 2; next.lock = a.to; }
  return next;
}
