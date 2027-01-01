import {personalities} from '../src/engine.js';
import {regions} from '../src/geography.js';
import {changesToOpenings, studyOpenings} from './openings.js';

// Solve each single-consul campaign once, then hold the region and first
// appointment constant for the three counterfactuals. The compact output
// still contains two witnesses when a victory is possible before day six.
export function successionStudy({maps = regions, openings = false, onCampaign} = {}) {
  const fixed = [], scheduled = [];
  function report({openings: lines, ...result}) {
    return openings ? {...result, openings: lines} : result;
  }
  for (const region of maps) {
    for (const personality of personalities) {
      const baseline = studyOpenings(personality, {region});
      fixed.push({region, personality, ...report(baseline),
        viable: baseline.openings.filter(o => o.earliestWinDay !== null).length});
      for (const successor of personalities) {
        if (successor === personality) continue;
        const result = studyOpenings(personality, {region, successor});
        const changes = changesToOpenings(baseline, result);
        const entry = {region, personality, successor, ...report(result), changes};
        scheduled.push(entry);
        onCampaign?.(entry);
      }
    }
  }
  const count = test => scheduled.filter(test).length;
  const summary = {
    campaigns: scheduled.length,
    winningAfterTransfer: count(r => r.afterTransfer.winningStates > 0),
    changed: count(({changes: c}) => c.rescued || c.invalidated),
    both: count(({changes: c}) => c.rescued && c.invalidated),
    earlyWinsPossible: count(r => r.winningStates > r.afterTransfer.winningStates),
    reachableStates: scheduled.reduce((n, r) => n + r.reachableStates, 0),
    winningStates: scheduled.reduce((n, r) => n + r.winningStates, 0)
  };
  return {summary, fixed, scheduled};
}
