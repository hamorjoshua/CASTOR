import {parseArgs} from 'node:util';
import {solve} from './solver.js';

const {values} = parseArgs({options: {json: {type: 'boolean'}}});
const result = solve();

if (values.json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log('Winnable:', result.winnable ? 'yes' : 'no');
  console.log('Reachable states:', result.reachableStates);
  console.log('Winning states:', result.winningStates);
  console.log('Earliest win:', result.winnable ? `day ${result.earliestWinDay}` : 'none');
  for (const [day, count] of Object.entries(result.winsByDay)) {
    console.log(`  Day ${day}: ${count} winning states`);
  }
}
