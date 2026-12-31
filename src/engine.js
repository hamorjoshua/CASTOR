export const goals = [1,9,15,23], chargers = [3,5,19,21], corners = [0,4,20,24], walls = [6,8,16,18];
export const original = 'glory';

export function initialState(personality = original) {
  if (!personalities.includes(personality)) throw new RangeError('Unknown co-consul');
  // Start of turn one includes its +2 recharge.
  return {turn:1, p:12, energy:4, score:0, hp:6, goals:[...goals], scars:[...corners], cd:[0,0,0,0], lock:null, status:'playing', note:'', personality};
}
export function neighbors(p) {
  return [p-5,p-1,p+1,p+5].filter(q => q>=0 && q<25 && Math.abs(p%5-q%5)+Math.abs(Math.floor(p/5)-Math.floor(q/5))===1 && !walls.includes(q));
}
export function legal(s,a) {
  if (s.status !== 'playing') return false;
  if (a.type === 'end') return true;
  if (!neighbors(s.p).includes(a.to) || a.to === s.lock) return false;
  if (a.type === 'step') return s.energy >= 1;
  return a.type === 'lock' && s.energy >= 2 && s.lock === null &&
    ![...s.goals,...s.scars,...chargers].includes(a.to);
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
    const i = chargers.indexOf(s.p);
    if (i !== -1 && !s.cd[i]) { s.energy = Math.min(6,s.energy+(auto?2:3)); s.cd[i] = 2; }
  }
}
// Breadth first in neighbors' north, west, east, south order. A consul can
// refuse certain roads, or rank a destination above a nearer one.
function roads(s, avoid = []) {
  const routes = new Map([[s.p,[]]]), queue = [s.p];
  for (let i=0; i<queue.length; i++) {
    const p = queue[i];
    for (const q of neighbors(p)) {
      if (q === s.lock || routes.has(q) || avoid.includes(q)) continue;
      routes.set(q,[...routes.get(p),q]); queue.push(q);
    }
  }
  return (targets, motive, priority = () => 0) => {
    const [target] = targets.filter(p => routes.has(p))
      .sort((a,b) => priority(b) - priority(a) || routes.get(a).length - routes.get(b).length || a - b);
    if (target != null) return {target, motive, route: routes.get(target)};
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
    const ready = chargers.filter((p, i) => !s.cd[i] && p !== s.p);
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
  const allies = goals.filter(p => !s.goals.includes(p) && !s.scars.includes(p));
  const shelter = safe(allies, 'shelter');
  const retreat = safe([12], 'retreat');
  // Once wounded, he would rather put the mountains between him and the camps.
  return s.hp < 6 ? retreat ?? shelter : shelter ?? retreat;
}

// The five junctions on the fixed board have three or four approaches.
// Closing an approach changes their prestige without moving the junction.
const junctions = [2, 10, 12, 14, 22];
export const approaches = (s, p) => neighbors(p).filter(q => q !== s.lock).length;

function vain(s) {
  const choose = roads(s);
  const venues = junctions.filter(p => p !== s.p);
  const audience = venues.filter(p => neighbors(p).some(q => goals.includes(q) && !s.goals.includes(q)));
  const visibility = p => approaches(s, p);
  return choose(audience, 'ovation', visibility) ?? choose(venues, 'display', visibility);
}

const policies = {glory, greedy, coward, vain};
export const personalities = Object.keys(policies);

export function forecast(state) {
  const s = structuredClone(state);
  const path = [], aims = [];
  const supplies = {forage: 0, depots: 0, march: 0, assault: 0, hold: 0};
  const orders = {state: s, path, aims, supplies};
  if (s.status !== 'playing') return orders;
  s.turn++;
  supplies.forage = s.energy < 6 ? 1 : 0;
  s.energy += supplies.forage;

  let choose = policies[s.personality ?? original];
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
  const next = structuredClone(s);
  if (a.type === 'step') { next.energy--; next.p = a.to; enter(next,false); }
  else { next.energy -= 2; next.lock = a.to; }
  return next;
}
