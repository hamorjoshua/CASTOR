import {initialState, legal, simulateAction} from './engine.js';
import {dispatches, validArmy} from './campaign.js';

// A best day is a local record only. It never changes the next army.
export function recordVictory(records, army) {
  if (army.status !== 'won') return records;
  const key = army.region + '/' + army.personality;
  if (records[key] <= army.turn) return records;
  return {...records, [key]: army.turn};
}

// Only sealed drafts enter the record. A same-square order can only be a
// garrison. The handover is a single decision, including the whole response.
export function seal(campaign, draft, forecast) {
  const actions = draft.slice(1).map((s, i) => s.p === draft[i].p
    ? {type: 'lock', to: s.lock} : {type: 'step', to: s.p});
  if (forecast) actions.push({type: 'end'});
  const next = {
    army: forecast?.state ?? draft.at(-1),
    journal: [...campaign.journal, ...dispatches(draft, forecast)],
    orders: [...(campaign.orders ?? []), ...actions]
  };
  // Keep the first known position of a campaign imported from an older save.
  if (campaign.anchor || !campaign.orders) next.anchor = campaign.anchor ?? campaign.army;
  return next;
}

function trace(start, actions) {
  const states = [start];
  for (const action of actions) {
    if (!action || !legal(states.at(-1), action)) return null;
    states.push(simulateAction(states.at(-1), action));
  }
  return states;
}

export function restoreDraft(campaign) {
  const {army, checkpoint} = campaign;
  if (!Array.isArray(checkpoint) || checkpoint.some(a => a?.type === 'end')) return [army];
  const draft = trace(army, checkpoint);
  return draft?.at(-1).status === 'playing' ? draft : [army];
}

export function recordedStates({army, orders, anchor}) {
  if (!Array.isArray(orders) || !orders.length) return null;
  const start = anchor ?? initialState(army.personality, army.region);
  if (!validArmy(start) || start.region !== army.region || start.personality !== army.personality) return null;
  const states = trace(start, orders);
  if (!states) return null;
  const last = states.at(-1);
  if (Object.keys(last).some(key => key !== 'note' && JSON.stringify(last[key]) !== JSON.stringify(army[key]))) return null;
  return states;
}

// Keep complete earlier days, then restore the current day's orders as an
// editable draft. Reloading returns to this point until another day is sealed.
export function rewind(campaign, states, index) {
  let start = index;
  while (start && campaign.orders[start - 1].type !== 'end') start--;
  const army = states[start];
  return {
    ...campaign, army,
    journal: campaign.journal.filter(entry => entry.day < army.turn),
    orders: campaign.orders.slice(0, start),
    checkpoint: campaign.orders.slice(start, index)
  };
}
