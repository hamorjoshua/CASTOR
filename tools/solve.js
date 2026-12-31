import {parseArgs} from 'node:util';
import {initialState, original, personalities} from '../src/engine.js';
import {boards, heartland, regions} from '../src/geography.js';
import {solve} from './solver.js';
import {compareOpenings, studyOpenings} from './openings.js';

const {values} = parseArgs({options: {
  json: {type: 'boolean'},
  all: {type: 'boolean'},
  region: {type: 'string'},
  atlas: {type: 'boolean'},
  personality: {type: 'string'},
  openings: {type: 'boolean'}
}});

const selected = values.personality ?? original;
const region = values.region ?? heartland;
const all = values.all || values.atlas;
if (!regions.includes(region) || (values.atlas && values.region !== undefined)) {
  console.error('Choose either --atlas or --region ' + regions.join('|'));
  process.exit(1);
}
if (!personalities.includes(selected) || (all && values.personality !== undefined)) {
  console.error('Choose --all, --atlas or --personality ' + personalities.join('|'));
  process.exit(1);
}

function printSummary(result) {
  console.log('Winnable:', result.winnable ? 'yes' : 'no');
  console.log('Reachable states:', result.reachableStates);
  console.log('Winning states:', result.winningStates);
  console.log('Earliest win:', result.winnable ? `day ${result.earliestWinDay}` : 'none');
  for (const [day, count] of Object.entries(result.winsByDay)) {
    console.log(`  Day ${day}: ${count} winning states`);
  }
  if (result.openings) {
    const viable = result.openings.filter(o => o.earliestWinDay !== null);
    const immediate = result.openings.filter(o => o.immediateDefeat);
    console.log(`Viable day-one handovers: ${viable.length} of ${result.openings.length}`);
    console.log('Immediate defeats:', immediate.length);
  }
}

const atlas = {};
for (const map of values.atlas ? regions : [region]) {
  const reports = {};
  atlas[map] = reports;
  if (!values.json && (values.region || values.atlas)) console.log('\n' + boards[map].name);
  for (const id of all ? personalities : [selected]) {
    reports[id] = values.openings ? studyOpenings(id, {region: map}) : solve({start: initialState(id, map)});
    if (!values.json) {
      if (all || values.personality) console.log('\nCampaign:', id);
      printSummary(reports[id]);
    }
  }
  if (!values.json && all && values.openings) {
    const {only, shared, fastestWithAll} = compareOpenings(reports);
    console.log('\nDay-one handovers across campaigns');
    for (const id of personalities) console.log(`  Winnable only with ${id}: ${only[id]}`);
    console.log('  Winnable with every consul:', shared);
    console.log('  Earliest victory possible with every consul:', fastestWithAll);
  }
}
if (values.json) {
  const report = values.atlas ? atlas : all ? atlas[region] : atlas[region][selected];
  console.log(JSON.stringify(report, null, 2));
}
