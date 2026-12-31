import {original} from './engine.js';

export const consuls = {
  glory: {
    name: 'Vellor', fullName: 'Titus Vellor', title: 'The Glory-Seeker',
    description: 'Seeks battle at the nearest enemy camp.',
    rule: 'Vellor takes the shortest open road to the nearest Morvenni camp. If you leave the army in a camp, he attacks on the spot.',
    firstWin: 7
  },
  greedy: {
    name: 'Maro', fullName: 'Lucan Maro', title: 'The Greedy',
    description: 'Plunders towns. When stores run low, he seeks grain first.',
    rule: 'Maro avoids enemy camps. With 3 or more supplies left in camp, he heads for the nearest unsecured town. With 1 or 2, he aims for the nearest ready depot on another square first, if one is accessible. Leave nothing and he sets out only for an adjacent prize, preferring grain to plunder. Once he takes the grain he turns toward the nearest unsecured town.',
    firstWin: 5
  },
  coward: {
    name: 'Cavor', fullName: 'Aulus Cavor', title: 'The Coward',
    description: 'Seeks allied walls. After losses, he retreats to C3.',
    rule: 'Cavor never enters an enemy camp or an unsecured town. At full strength he seeks the nearest allied town. Below 6 strength he prefers home ground at C3. If his first refuge is cut off, he tries the other. Once safe, he stays put.',
    firstWin: 9
  },
  vain: {
    name: 'Orlen', fullName: 'Gaius Orlen', title: 'The Vain',
    description: 'Parades at busy crossroads, favoring those near allies.',
    rule: 'Orlen parades on open ground with at least three connecting roads. He rules out his starting square and prefers junctions beside an allied town. Among his choices he favors the most open roads, then the shortest march. A garrison can cost a junction an approach.',
    firstWin: 7
  }
};

export const colleague = s => consuls[s.personality ?? original];
