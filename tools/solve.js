import {parseArgs} from 'node:util';
import {solve} from './solver.js';
import {createRules} from '../src/engine.js';
import {maps} from '../src/maps.js';
import {consuls} from '../src/consuls.js';

const {values} = parseArgs({options: {
  json: {type: 'boolean'},
  map: {type: 'string', default: 'plains'},
  consul: {type: 'string', default: 'glory'}
}});
const map = maps[values.map], consul = consuls[values.consul];
if (!map) throw new Error(`Unknown map "${values.map}". Maps: ${Object.keys(maps).join(', ')}`);
if (!consul) throw new Error(`Unknown co-consul "${values.consul}". Co-consuls: ${Object.keys(consuls).join(', ')}`);
const result = solve({rules: createRules(map, consul)});

if (values.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Map: ${map.id} · co-consul: ${consul.id}`);
  console.log('Winnable:', result.winnable ? 'yes' : 'no');
  console.log('Reachable states:', result.reachableStates);
  console.log('Winning states:', result.winningStates);
  console.log('Earliest win:', result.winnable ? `day ${result.earliestWinDay}` : 'none');
  for (const [day, count] of Object.entries(result.winsByDay)) {
    console.log(`  Day ${day}: ${count} winning states`);
  }
}
