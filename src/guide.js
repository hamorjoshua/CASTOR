import {button, modal} from './shell.js';
import {icon, art} from './symbols.js';
import {coord, outcome} from './campaign.js';
import {colleague, consuls} from './consuls.js';
import {personalities, original} from './engine.js';
import {boards, geography, regions, heartland} from './geography.js';
import {thumbnail} from './map.js';

export const dismiss = button('close', icon('close') + '<span class="sr-only">Close</span>', {cls: 'dismiss'});

export function chooseRegion(s, records) {
  let total = 0;
  const charts = regions.map(id => {
    const board = boards[id];
    const won = personalities.filter(c => records[id + '/' + c]).length;
    total += won;
    const active = id === s.region;
    return button('region-' + id, `
      ${thumbnail(id)}
      <strong>${board.name}</strong>
      <span class="challenge">${board.challenge}</span>
      <span class="tally">${icon('wreath')}${won} / 4 <span class="sr-only">campaigns won</span>
        ${active ? '<span>Current</span>' : ''}</span>`,
      {cls: active ? 'chart current' : 'chart'});
  }).join('');
  modal('Campaign atlas', `${dismiss}
    <p class="atlas-count">Choose a region <span>${icon('wreath')}${total} of ${regions.length * personalities.length} won</span></p>
    <div class="charts">${charts}</div>`,
    button('close', 'Return to map'));
}

function briefing(board) {
  return `<div class="briefing">${thumbnail(board.id)}
    <p><strong>${board.name}</strong>${board.briefing}</p>
  </div>`;
}

export function chooseConsul(s, region, replacing, records) {
  const options = personalities.map(id => {
    const c = consuls[id], best = records[region + '/' + id];
    const first = id === original && region === heartland;
    return `<label class="candidate">
      ${art('portrait ' + id)}
      <span>
        <strong>${c.fullName}</strong>
        <span class="epithet">${c.title}${first ? ' · Original<span class="sr-only"> campaign</span>' : ''}</span>
        <span class="description">${c.description}</span>
        ${best ? `<span class="best">${icon('wreath')}Best · Day ${best}</span>` : ''}
      </span>
      <input type="radio" name="consul" value="${id}" ${id === s.personality ? 'checked' : ''}>
    </label>`;
  }).join('');
  modal('Choose a co-consul', `${dismiss}
    ${briefing(boards[region])}
    <fieldset class="candidates" data-region="${region}"><legend class="sr-only">Co-consul for the new campaign</legend>${options}</fieldset>
    ${replacing ? '<p class="replace">A new campaign replaces your orders and dispatches.</p>' : ''}`,
    button('new', icon('map') + 'Regions') + button('reset', 'Begin campaign' + icon('arrow'), {cls: 'primary'}));
}

export function fieldGuide(s) {
  const c = colleague(s), board = geography(s);
  const junctions = s.personality === 'vain' ? `<p>Junctions in this region · ${board.junctions.map(coord).join(', ')}.</p>` : '';
  modal('Field guide', `${dismiss}
    <p>The Senate has given two consuls one army. Secure the allegiance of <strong>all four towns</strong> before the twelve-day season ends.</p>
    ${briefing(board)}
    <p class="bio">${art('portrait ' + s.personality)}<span><strong>${c.fullName} · ${c.title}</strong><br>${c.description}</span></p>
    <h3>${c.name}’s orders</h3>
    <p>${c.rule}</p>${junctions}
    <p>The <strong>red dashed line</strong> traces his exact march if you hand over now. The arrow marks his last square. A small red flag marks an objective he will not reach. The written route lists every stage, even if he doubles back.</p>
    <p>He takes the shortest open road. Tied destinations go by row, then column, starting at A1. For equal roads he prefers north, west, east, then south.</p>
    <p><strong>Every supply you leave in camp fuels his march.</strong> He adds 1 from forage up to the limit of 6. Each stage costs 1. When he halts or no road is open, the army uses the balance in camp.</p>
    <p>Entering an enemy camp stops him. The assault costs 2 strength and exhausts the stores. He sacks any unsecured town he enters. It becomes an enemy camp and the campaign is lost. With supplies to spare, he also assaults the new camp.</p>
    <h3>Your command</h3>
    <p>You command on odd days, ${c.name} on even days. On day 1 the army stands at C3 with 4 supplies, 6 strength and no allies. At the close of day 12 the Senate recalls the army. Until then, 2 supplies arrive from the rear each time command returns to you.</p>
    <p><strong>March · 1 supply.</strong> Choose a marked square directly north, west, east or south. Issue as many orders as supplies permit. You may also hand over without marching.</p>
    <p><strong>Garrison · 2 supplies.</strong> Once on your day, post a garrison on adjacent open ground, including a secured town. Neither consul may pass through it. The garrison withdraws when you resume command.</p>
    <p><strong>Undo</strong> any number of orders before handover. Handover saves the campaign and seals the day’s orders.</p>
    <h3>The field</h3>
    <p>${art('town')}<strong>Towns.</strong> March into a town to secure one ally. A check marks its allegiance. The fourth wins the campaign immediately.</p>
    <p>${art('stronghold')}<strong>Enemy camps · −2 strength.</strong> The Morvenni ring their tents with sharpened stakes. Each entry costs the army 2 strength. At zero strength the army falls and the campaign is lost.</p>
    <p>${art('depot')}<strong>Depots.</strong> On entry a ready depot yields 3 supplies to you or 2 to ${c.name}, up to the limit of 6. Its counter starts at 2 and falls by one at the end of each of his days. At zero it is ready again.</p>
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
  const heading = `<p class="bio">${art('portrait ' + army.personality)}<span>${geography(army).name}<br><strong>${c.fullName} · ${c.title}</strong></span></p>`;
  modal('Dispatches', dismiss + heading + record.innerHTML + latest +
    (army.status === 'playing' && !journal.length ? '<p>Orders will be recorded here at handover.</p>' : ''), button('close', 'Return to map', {cls: 'primary'}));
}
