// Read each survey from A1 to E5. C = camp, T = town, D = depot.
// A dot is open ground. Mountains (^) and sea (~) are impassable.
export const heartland = 'heartland';

const surveys = {
  heartland: {
    name: 'The Heartland',
    exercise: {
      drafts: [['B3', '#C3'], ['C2', 'C1', 'D1', 'E1', 'E2']],
      question: 'What keeps Cavor at B3 in the first plan? In the second, which junction could display Orlen’s standard to Nerium?'
    },
    appointment: ['coward', 'vain'],
    counsel: 'Allied walls give Cavor shelter. To Orlen, the same towns offer an audience. Watch the roads beside them.',
    challenge: 'Learn the four personalities.',
    briefing: 'Four roads lead out from C3. The enemy holds the corners. Watch how each colleague uses the same roads.',
    names: ['Velora', 'Nerium', 'Albara', 'Sentina'],
    rows: ['CT.DC', 'D^.^T', '.....', 'T^.^D', 'CD.TC']
  },
  pass: {
    name: 'The Mountain Pass',
    exercise: {
      drafts: [['B3', 'B2', 'A2'], ['#B3']],
      question: 'Which camp will Vellor attack from each valley? Trace Cavor’s road back to C3 from each camp.'
    },
    appointment: ['glory', 'coward'],
    counsel: 'Vellor may lose men in the pass. A wounded army will draw Cavor back to C3. Which road should he find open?',
    challenge: 'Control the only crossing.',
    briefing: 'The valleys meet at C3. Once you cross the ridge, a single garrison can close the road behind you.',
    names: ['Lavia', 'Corven', 'Nivara', 'Ostella'],
    rows: ['CD^CT', 'T.^.D', '....T', '.^^^C', 'TC^DD']
  },
  granaries: {
    name: 'The Granaries',
    exercise: {
      drafts: [['C4'], ['C4', 'B4', 'A4', 'A3']],
      question: 'Which stores will still be ready after Orlen’s march? Where could Maro take the army on a short ration?'
    },
    appointment: ['vain', 'greedy'],
    counsel: 'Orlen passes the storehouses on his way to a crowd. Count how far their grain could carry Maro when he arrives.',
    challenge: 'Decide who takes the grain.',
    briefing: 'The four depots form a single chain in the northwest. An untouched depot can carry your colleague far beyond his usual reach.',
    names: ['Ambria', 'Terva', 'Silana', 'Olenna'],
    rows: ['DD^TC', 'DC.C.', 'D^...', 'T..^^', 'C..TT']
  },
  frontier: {
    name: 'The Frontier',
    exercise: {
      drafts: [['C2'], ['#C4']],
      question: 'Where does Maro stop in each plan? Find the nearest camp to each of those squares and count the stages to it.'
    },
    appointment: ['greedy', 'glory'],
    counsel: 'Maro skirts the enemy camps. Vellor marches straight at them. Consider which towns lie on his approach.',
    challenge: 'Weigh new allies against losses.',
    briefing: 'Every town borders an enemy camp. Two camps guard each northern town. Choose which approach is worth the casualties.',
    names: ['Bressa', 'Valtis', 'Carna', 'Dravon'],
    rows: ['DTCTD', '^C.CT', 'D^..^', 'C...^', 'T.D..']
  },
  peninsula: {
    name: 'The Peninsula',
    exercise: {
      drafts: [['C2', 'C3'], ['C2', '#C3']],
      question: 'Which order keeps Orlen off the central road? When the garrison leaves, how far away is the nearest enemy?'
    },
    appointment: ['vain', 'glory'],
    counsel: 'Orlen seeks the inland junctions. Once Vellor takes the standard, the nearest enemy may draw him away from the coast.',
    challenge: 'Keep a road back from the coast.',
    briefing: 'Three headlands end in towns at A2, C5 and E5. Count the return march before committing to any shore.',
    names: ['Pelora', 'Maris', 'Avela', 'Cyrra'],
    rows: ['DDC~D', 'T~.~C', '~~..T', '.C.~D', 'C~T~T']
  },
  crossroads: {
    name: 'The Crossroads',
    exercise: {
      drafts: [['C4'], ['C2', 'D2']],
      question: 'Orlen parades one stage in either plan. From each stopping place, which camp would Vellor choose?'
    },
    appointment: ['vain', 'glory'],
    counsel: 'The busiest junction may invite a parade today and a costly assault two days later. Trace both routes before you march.',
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

export function featured(s) {
  const [first, successor] = geography(s).appointment;
  return first === s.personality && successor === s.successor;
}
