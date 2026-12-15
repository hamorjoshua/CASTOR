// Co-consuls are route rules. On his day the engine asks his rule for a route
// before every stage and marches the first cell of it, so a rule may change
// its mind as supplies, towns and strongholds change.
//
// A rule receives (state, board) and returns:
//   - an array of cells, starting with the next cell to enter: march on;
//   - an empty array: act where the army stands (an assault, if it stands on
//     a stronghold), then halt;
//   - null: halt without acting.
// Rules must be deterministic and must only step to cells in
// board.neighbors(p) that are not board.blocked(state, q), so the forecast
// stays exact.

/** Shortest routes from the army's cell, the first found in neighbour order. */
export function routesFrom(state, board) {
  const routes = new Map([[state.p, []]]), queue = [state.p];
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    for (const q of board.neighbors(p)) {
      if (board.blocked(state, q) || routes.has(q)) continue;
      routes.set(q, [...routes.get(p), q]); queue.push(q);
    }
  }
  return routes;
}

/** The route to the nearest reachable cell of a list; ties go to the lower cell id. */
export function nearest(routes, cells) {
  const targets = cells.filter(p => routes.has(p))
    .sort((a, b) => routes.get(a).length - routes.get(b).length || a - b);
  return targets.length ? routes.get(targets[0]) : null;
}

export const consuls = Object.freeze({
  // Titus Vellor: marches on the nearest enemy stronghold.
  glory: Object.freeze({
    id: 'glory',
    route: (state, board) => nearest(routesFrom(state, board), state.scars)
  })
});

export const defaultConsul = consuls.glory;
