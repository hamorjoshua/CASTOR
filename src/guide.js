import {button, modal} from './shell.js';
import {icon, art} from './symbols.js';
import {outcome} from './campaign.js';

const dismiss = button('close', icon('close') + '<span class="sr-only">Close</span>', {cls: 'dismiss'});

export function fieldGuide() {
  modal('Field guide', `${dismiss}
    <p>The Senate has given two consuls one army. Secure the allegiance of <strong>all four towns</strong> before the twelve-day season ends.</p>
    <p class="bio">${art('portrait')}<span><strong>Titus Vellor, co-consul</strong><br>Acclaimed by the legions, Vellor seeks glory at the nearest Morvenni war camp.</span></p>
    <h3>Your command</h3>
    <p>You hold command on odd days, Vellor on even days. On day 1 the army stands at C3 with 4 supplies, 6 strength and no allies. The camp holds at most 6 supplies.</p>
    <p><strong>March · 1 supply.</strong> Choose a marked square directly north, west, east or south. Issue as many orders as supplies permit. You may also hand over without marching.</p>
    <p><strong>Garrison · 2 supplies.</strong> Once on your day, post a garrison on adjacent open ground, including a secured town. Neither consul may pass through it. The garrison withdraws when you resume command.</p>
    <p><strong>Undo</strong> any number of orders before handover. Only confirmed orders enter the record. Handover saves the campaign and cannot be undone.</p>
    <h3>The field</h3>
    <p>${art('town')}<strong>Towns.</strong> March into a town to secure one ally. A check marks its allegiance. The fourth wins the campaign immediately. The earliest victory is day 7.</p>
    <p>${art('stronghold')}<strong>Enemy camps · −2 strength.</strong> The Morvenni ring their tents with sharpened stakes. Each entry costs the army 2 strength. At zero strength the army falls and the campaign is lost.</p>
    <p>${art('depot')}<strong>Depots.</strong> On entry a ready depot yields 3 supplies to you or 2 to Vellor. Its counter starts at 2 and falls by one at the end of each of Vellor’s days. At zero it is ready again.</p>
    <p>${art('mountains')}<strong>Mountains.</strong> Impassable to both consuls.</p>
    <h3>Vellor’s orders</h3>
    <p>The red dashed line shows his exact march if you hand over now. <strong>Every supply you leave in camp fuels his march.</strong> He adds 1 from forage and spends 1 per stage until the stores run out or he meets an enemy camp.</p>
    <p>Vellor takes the shortest open road to the nearest reachable enemy camp. Equal targets are settled by row, then column, starting at A1. On equal roads he prefers north, west, east, then south.</p>
    <p>He sacks any unsecured town he enters. The Morvenni camp in its ruins and the campaign is lost. At an enemy camp, even if already there, his assault costs 2 strength and exhausts the stores. If no route is open, he spends the stores in camp.</p>
    <p>At the close of day 12 the Senate recalls the army. Until then, each time command returns to you, 2 supplies arrive from the rear.</p>`,
    button('new', 'Restart…') + button('close', 'Return to map', {cls: 'primary'}));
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
  modal('Dispatches', dismiss + record.innerHTML + latest +
    (army.status === 'playing' && !journal.length ? '<p>Orders will be recorded here at handover.</p>' : ''), button('close', 'Return to map', {cls: 'primary'}));
}
