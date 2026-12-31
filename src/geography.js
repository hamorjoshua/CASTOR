// Read each survey from A1 to E5. C = camp, T = town, D = depot.
// A dot is open ground. Mountains (^) and sea (~) are impassable.
export const heartland = 'heartland';

const surveys = {
  heartland: {
    name: 'The Heartland',
    challenge: 'Learn the four personalities.',
    briefing: 'Four roads lead out from C3. The enemy holds the corners. Watch how each colleague uses the same roads.',
    names: ['Velora', 'Nerium', 'Albara', 'Sentina'],
    rows: ['CT.DC', 'D^.^T', '.....', 'T^.^D', 'CD.TC']
  },
  pass: {
    name: 'The Mountain Pass',
    challenge: 'Control the only crossing.',
    briefing: 'The valleys meet at C3. Once you cross the ridge, a single garrison can close the road behind you.',
    names: ['Lavia', 'Corven', 'Nivara', 'Ostella'],
    rows: ['CD^CT', 'T.^.D', '....T', '.^^^C', 'TC^DD']
  },
  granaries: {
    name: 'The Granaries',
    challenge: 'Decide who takes the grain.',
    briefing: 'The four depots form a single chain in the northwest. An untouched depot can carry your colleague far beyond his usual reach.',
    names: ['Ambria', 'Terva', 'Silana', 'Olenna'],
    rows: ['DD^TC', 'DC.C.', 'D^...', 'T..^^', 'C..TT']
  },
  frontier: {
    name: 'The Frontier',
    challenge: 'Weigh new allies against losses.',
    briefing: 'Every town borders an enemy camp. Two camps guard each northern town. Choose which approach is worth the casualties.',
    names: ['Bressa', 'Valtis', 'Carna', 'Dravon'],
    rows: ['DTCTD', '^C.CT', 'D^..^', 'C...^', 'T.D..']
  },
  peninsula: {
    name: 'The Peninsula',
    challenge: 'Keep a road back from the coast.',
    briefing: 'Three headlands end in towns at A2, C5 and E5. Count the return march before committing to any shore.',
    names: ['Pelora', 'Maris', 'Avela', 'Cyrra'],
    rows: ['DDC~D', 'T~.~C', '~~..T', '.C.~D', 'C~T~T']
  },
  crossroads: {
    name: 'The Crossroads',
    challenge: 'Choose which road tempts him.',
    briefing: 'Eight junctions link the towns. Close one approach to break a tie or draw a parade to a different crossroad.',
    names: ['Olvia', 'Calara', 'Tessen', 'Lucerna'],
    rows: ['DTT.D', 'C..C.', '^..C^', 'C...T', 'DT^.D']
  }
};

function survey(id, data) {
  const tiles = [...data.rows.join('')];
  const cells = (...kinds) => tiles.flatMap((type, p) => kinds.includes(type) ? [p] : []);
  const blocked = cells('^', '~');
  const roads = tiles.map((_, p) => blocked.includes(p) ? [] :
    [p-5, p-1, p+1, p+5].filter(q =>
      q >= 0 && q < 25 && Math.abs(p % 5 - q % 5) <= 1 && !blocked.includes(q)));
  const towns = cells('T');
  return {
    ...data, id, towns, camps: cells('C'), depots: cells('D'), mountains: cells('^'), sea: cells('~'),
    roads, junctions: cells('.').filter(p => roads[p].length >= 3),
    townNames: Object.fromEntries(towns.map((p, i) => [p, data.names[i]]))
  };
}

export const regions = Object.keys(surveys);
export const boards = Object.fromEntries(regions.map(id => [id, survey(id, surveys[id])]));
export const geography = s => boards[s?.region ?? heartland];
