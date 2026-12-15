import {defaultMap, mapProblems} from './maps.js';
import {defaultConsul} from './consuls.js';

/**
 * Build the rules for one campaign: a map (see maps.js) and a co-consul
 * (see consuls.js). The result is pure and deterministic, and has the same
 * shape as this module's default exports, so the solver accepts it as `rules`.
 */
export function createRules(map = defaultMap, consul = defaultConsul) {
  const problems = mapProblems(map);
  if (problems.length) throw new Error('Invalid map: ' + problems.join('; '));
  const {width, height, walls, towns, strongholds, depots} = map;
  const size = width * height, target = 3 * towns.length;

  function initialState() {
    // Start of turn one includes its +2 recharge.
    return {turn:1, p:map.start, energy:map.supplies, score:0, hp:map.strength, goals:[...towns],
      scars:[...strongholds], cd:depots.map(() => 0), lock:null, status:'playing', note:''};
  }
  function neighbors(p) {
    const x = p % width, y = Math.floor(p / width);
    return [[x, y-1], [x-1, y], [x+1, y], [x, y+1]]
      .filter(([i, j]) => i >= 0 && i < width && j >= 0 && j < height)
      .map(([i, j]) => j * width + i)
      .filter(q => !walls.includes(q));
  }
  const board = {map, neighbors, blocked: (s, q) => q === s.lock};

  function legal(s,a) {
    if (s.status !== 'playing') return false;
    if (a.type === 'end') return true;
    if (!neighbors(s.p).includes(a.to) || a.to === s.lock) return false;
    if (a.type === 'step') return s.energy >= 1;
    return a.type === 'lock' && s.energy >= 2 && s.lock === null &&
      ![...s.goals,...s.scars,...depots].includes(a.to);
  }
  function enter(s,auto) {
    if (s.goals.includes(s.p)) {
      s.goals = s.goals.filter(p => p !== s.p);
      if (auto) s.scars.push(s.p);
      else {
        s.score += 3;
        if (s.score === target) { s.status = 'won'; s.note = 'All four score nodes collected.'; }
      }
    } else if (s.scars.includes(s.p)) {
      s.hp = Math.max(0,s.hp-2);
      if (auto) s.energy = 0;
      if (!s.hp) { s.status = 'lost'; s.note = 'Vessel integrity reached zero.'; }
    } else {
      const i = depots.indexOf(s.p);
      if (i !== -1 && !s.cd[i]) { s.energy = Math.min(6,s.energy+(auto?2:3)); s.cd[i] = 2; }
    }
  }
  function forecast(state) {
    const s = structuredClone(state), path = [];
    if (s.status !== 'playing') return {state:s,path};
    s.turn++; s.energy = Math.min(6,s.energy+1);
    while (s.energy && s.status === 'playing') {
      const route = consul.route(s, board);
      if (!route?.length) {
        if (route) enter(s,true); // Acting where he stands, e.g. assaulting a stronghold.
        s.energy = 0; break;
      }
      const next = route[0];
      if (!neighbors(s.p).includes(next) || board.blocked(s, next) || next < 0 || next >= size)
        throw new Error(`Co-consul ${consul.id} chose an illegal stage to ${next}`);
      s.p = next; path.push(s.p); s.energy--; enter(s,true);
    }
    s.cd = s.cd.map(x => Math.max(0,x-1));
    if (s.status === 'playing') {
      if (s.score+s.goals.length*3<target) { s.status = 'lost'; s.note = 'The automaton corrupted a score node.'; }
      else if (s.turn === map.days) { s.status = 'lost'; s.note = `Turn ${map.days} ended before all four nodes were collected.`; }
      else { s.turn++; s.energy = Math.min(6,s.energy+2); s.lock = null; s.note = 'Control returned to you.'; }
    }
    return {state:s,path};
  }
  function simulateAction(s,a) {
    if (!legal(s,a)) return s;
    if (a.type === 'end') return forecast(s).state;
    const next = structuredClone(s);
    if (a.type === 'step') { next.energy--; next.p = a.to; enter(next,false); }
    else { next.energy -= 2; next.lock = a.to; }
    return next;
  }

  return Object.freeze({map, consul, goals:towns, chargers:depots, corners:strongholds, walls,
    initialState, neighbors, legal, forecast, simulateAction});
}

// The default campaign: the original board with Titus Vellor.
const rules = createRules();
export const {goals, chargers, corners, walls, initialState, neighbors, legal, forecast, simulateAction} = rules;
