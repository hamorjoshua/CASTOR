export const goals = [1,9,15,23], chargers = [3,5,19,21], corners = [0,4,20,24], walls = [6,8,16,18];
export function initialState() {
  // Start of turn one includes its +2 recharge.
  return {turn:1, p:12, energy:4, score:0, hp:6, goals:[...goals], scars:[...corners], cd:[0,0,0,0], lock:null, status:'playing', note:''};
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
// Neighbor order chooses the first shortest route to each cell.
function routeToScar(s) {
  const routes = new Map([[s.p,[]]]), queue = [s.p];
  for (let i=0; i<queue.length; i++) {
    const p = queue[i];
    for (const q of neighbors(p)) {
      if (q === s.lock || routes.has(q)) continue;
      routes.set(q,[...routes.get(p),q]); queue.push(q);
    }
  }
  const targets = s.scars.filter(p => routes.has(p)).sort((a,b) => routes.get(a).length-routes.get(b).length || a-b);
  return routes.get(targets[0]);
}
export function forecast(state) {
  const s = structuredClone(state), path = [];
  if (s.status !== 'playing') return {state:s,path};
  s.turn++; s.energy = Math.min(6,s.energy+1);
  while (s.energy && s.status === 'playing') {
    const route = routeToScar(s);
    if (!route?.length) {
      if (route) enter(s,true); // Already standing on the target scar.
      s.energy = 0; break;
    }
    s.p = route[0]; path.push(s.p); s.energy--; enter(s,true);
  }
  s.cd = s.cd.map(x => Math.max(0,x-1));
  if (s.status === 'playing') {
    if (s.score+s.goals.length*3<12) { s.status = 'lost'; s.note = 'The automaton corrupted a score node.'; }
    else if (s.turn === 12) { s.status = 'lost'; s.note = 'Turn 12 ended before all four nodes were collected.'; }
    else { s.turn++; s.energy = Math.min(6,s.energy+2); s.lock = null; s.note = 'Control returned to you.'; }
  }
  return {state:s,path};
}
export function simulateAction(s,a) {
  if (!legal(s,a)) return s;
  if (a.type === 'end') return forecast(s).state;
  const next = structuredClone(s);
  if (a.type === 'step') { next.energy--; next.p = a.to; enter(next,false); }
  else { next.energy -= 2; next.lock = a.to; }
  return next;
}
