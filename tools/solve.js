import {parseArgs} from 'node:util';
import {initialState, original, personalities} from '../src/engine.js';
import {solve} from './solver.js';
import {compareOpenings, studyOpenings} from './openings.js';

const {values} = parseArgs({options: {
  json: {type: 'boolean'},
  all: {type: 'boolean'},
  personality: {type: 'string'},
  openings: {type: 'boolean'}
}});

const selected = values.personality ?? original;
if (!personalities.includes(selected) || (values.all && values.personality !== undefined)) {
  console.error('Choose either --all or --personality ' + personalities.join('|'));
  process.exit(1);
}

const reports = {};
for (const id of values.all ? personalities : [selected]) {
  const result = values.openings ? studyOpenings(id) : solve({start: initialState(id)});
  reports[id] = result;
  if (values.json) continue;
  if (values.all || values.personality) console.log('\nCampaign:', id);
  console.log('Winnable:', result.winnable ? 'yes' : 'no');
  console.log('Reachable states:', result.reachableStates);
  console.log('Winning states:', result.winningStates);
  console.log('Earliest win:', result.winnable ? `day ${result.earliestWinDay}` : 'none');
  for (const [day, count] of Object.entries(result.winsByDay)) {
    console.log(`  Day ${day}: ${count} winning states`);
  }
  if (values.openings) {
    const viable = result.openings.filter(o => o.earliestWinDay !== null);
    const immediate = result.openings.filter(o => o.immediateDefeat);
    console.log(`Viable day-one handovers: ${viable.length} of ${result.openings.length}`);
    console.log('Immediate defeats:', immediate.length);
  }
}
if (values.json) {
  console.log(JSON.stringify(values.all ? reports : reports[selected], null, 2));
} else if (values.all && values.openings) {
  const {only, shared, fastestWithAll} = compareOpenings(reports);
  console.log('\nDay-one handovers across campaigns');
  for (const id of personalities) console.log(`  Winnable only with ${id}: ${only[id]}`);
  console.log('  Winnable with every consul:', shared);
  console.log('  Earliest victory possible with every consul:', fastestWithAll);
}
