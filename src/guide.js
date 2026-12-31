import {button, modal} from './shell.js';
import {art} from './symbols.js';
import {coord, outcome} from './campaign.js';
import {colleague, consuls} from './consuls.js';
import {forecast, retain} from './engine.js';
import {featured, geography} from './geography.js';
import {briefing, dismiss} from './roster.js';
import {dispatch, tablet} from './appointments.js';
import {routeReport} from './orders.js';

export function compareRoutes(s) {
  const held = retain(s);
  modal('Day 6 · Two routes', `${dismiss}
    ${tablet(s)}
    <div class="routes">
      ${routeReport(held, forecast(held), false)}
      ${routeReport(s, forecast(s), true)}
    </div>
    <p class="direction">On handover, ${colleague(s).name} takes the standard.</p>`,
    button('close', 'Return to orders', {cls: 'primary'}));
}

function portrait(id) {
  const c = consuls[id];
  return `<p class="bio">${art('portrait ' + id)}<span><strong>${c.fullName} · ${c.title}</strong><br>${c.description}</span></p>
    <h3>${c.name}’s orders</h3><p>${c.rule}</p>`;
}

function exercise({drafts, question}) {
  const describe = square => square.startsWith('#') ? 'Garrison ' + square.slice(1) : square;
  return `<details class="exercise">
    <summary>Field exercise · Two openings</summary>
    <p>At C3 on day 1, try each plan separately. Read the forecast and undo the orders before handing over.</p>
    <ol>${drafts.map(plan => `<li>${plan.map(describe).join(' → ')}</li>`).join('')}</ol>
    <p>${question}</p>
  </details>`;
}

export function fieldGuide(s) {
  const c = colleague(s), board = geography(s);
  const junctions = [s.personality, s.successor].includes('vain') ? `<p>Junctions in this region · ${board.junctions.map(coord).join(', ')}.</p>` : '';
  const appointments = s.successor ? `${dispatch(s)}
    <p>You command on odd days. On day 5, <strong>Compare routes</strong> shows both plans for the same army. Only ${consuls[s.successor].name}’s orders will be carried out. No troops, supplies or depots reset. A garrison posted on day 5 stands through day 6. Securing all four towns before the transfer still wins.</p>` : '';
  modal('Field guide', `${dismiss}
    <p>The Senate has given two consuls one army. Secure the allegiance of <strong>all four towns</strong> before the twelve-day season ends.</p>
    ${briefing(board)}
    ${appointments}
    ${featured(s) ? exercise(board.exercise) : ''}
    ${portrait(s.personality)}
    ${s.successor ? portrait(s.successor) : ''}${junctions}
    <h3>The next march</h3>
    <p>The <strong>red dashed line</strong> traces his exact march if you hand over now. The arrow marks his last square. A small red flag marks an objective he will not reach. The written route lists every stage, even if he doubles back.</p>
    <p>He takes the shortest open road. Tied destinations go by row, then column, starting at A1. For equal roads he prefers north, west, east, then south.</p>
    <p><strong>Every supply you leave in camp fuels his march.</strong> He adds 1 from forage up to the limit of 6. Each stage costs 1. When he halts or no road is open, the army uses the balance in camp.</p>
    <p>Entering an enemy camp stops him. The assault costs 2 strength and exhausts the stores. He sacks any unsecured town he enters. It becomes an enemy camp and the campaign is lost. With supplies to spare, he also assaults the new camp.</p>
    <h3>Your command</h3>
    <p>${s.successor ? '' : 'You command on odd days, ' + c.name + ' on even days. '}On day 1 the army stands at C3 with 4 supplies, 6 strength and no allies. At the close of day 12 the Senate recalls the army. Until then, 2 supplies arrive from the rear each time command returns to you.</p>
    <p><strong>March · 1 supply.</strong> Choose a marked square directly north, west, east or south. Issue as many orders as supplies permit. You may also hand over without marching.</p>
    <p><strong>Garrison · 2 supplies.</strong> Once on your day, post a garrison on adjacent open ground, including a secured town. Neither consul may pass through it. The garrison withdraws when you resume command.</p>
    <p><strong>Undo</strong> any number of orders before handover. Handover saves the campaign and seals the day’s orders.${s.successor ? ' On day 5, unfinished orders also survive reopening and remain editable.' : ''}</p>
    <h3>The field</h3>
    <p>${art('town')}<strong>Towns.</strong> March into a town to secure one ally. A check marks its allegiance. The fourth wins the campaign immediately.</p>
    <p>${art('stronghold')}<strong>Enemy camps · −2 strength.</strong> The Morvenni ring their tents with sharpened stakes. Each entry costs the army 2 strength. At zero strength the army falls and the campaign is lost.</p>
    <p>${art('depot')}<strong>Depots.</strong> On entry a ready depot yields 3 supplies to you or 2 to your colleague, up to the limit of 6. Its counter starts at 2 and falls by one at the end of each of his days. At zero it is ready again.</p>
    <p>${board.sea.length ? art('sea') + '<strong>Sea.</strong>' : art('mountains') + '<strong>Mountains.</strong>'} Impassable to both consuls.</p>`,
    button('new', 'New campaign') + button('close', 'Return to map', {cls: 'primary'}));
}

export function showJournal(journal, army) {
  const record = document.createElement('div');
  for (const {day, text} of journal) {
    const line = document.createElement('p');
    const title = document.createElement('strong');
    title.textContent = `Day ${day}. `;
    line.append(title, text);
    record.append(line);
  }
  let latest = '';
  if (army.status === 'playing') {
    latest = `<p><strong>Day ${army.turn}.</strong> ${army.turn === 1 ?
      'The Senate orders four alliances. You take command at C3.' : 'Command resumed. Supplies arrived from the rear.'}</p>`;
  } else if (!journal.length) {
    latest = `<p><strong>Day ${army.turn}.</strong> ${outcome(army)}</p>`;
  }
  const c = colleague(army);
  const heading = army.successor ? dispatch(army) : `<p class="bio">${art('portrait ' + army.personality)}<span>${geography(army).name}<br><strong>${c.fullName} · ${c.title}</strong></span></p>`;
  modal('Dispatches', dismiss + heading + record.innerHTML + latest +
    (army.status === 'playing' && !journal.length ? '<p>Orders will be recorded here at handover.</p>' : ''), button('close', 'Return to map', {cls: 'primary'}));
}
