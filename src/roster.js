import {button, modal} from './shell.js';
import {art, icon} from './symbols.js';
import {consuls} from './consuls.js';
import {original, personalities} from './engine.js';
import {boards, featured, heartland, regions} from './geography.js';
import {campaignKey} from './record.js';
import {thumbnail} from './map.js';
import {pairing, tablet} from './appointments.js';

export const dismiss = button('close', icon('close') + '<span class="sr-only">Close</span>', {cls: 'dismiss'});
const begin = button('reset', 'Begin campaign' + icon('arrow'), {cls: 'primary'});
const back = button('regions', icon('map') + 'Regions');
const custom = button('custom', 'Custom campaign');
const mode = (id, title, active) => button(id, title, {pressed: active});

function landscape(id) {
  const src = new URL(`./art/${id}.webp`, import.meta.url).href;
  return `<img class="panorama" width="1512" height="504" alt="" src="${src}">`;
}

export function briefing(board, appointment = false) {
  return `<div class="survey">
    ${landscape(board.id)}
    ${appointment ? `<span aria-hidden="true" class="province">${board.name}</span>` : ''}
    <div class="briefing">${thumbnail(board.id)}
      <p><strong>${board.name}</strong>${board.briefing}</p>
    </div>
  </div>`;
}

function classicOptions(s, region, records) {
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
  return `${briefing(boards[region])}
    <fieldset class="candidates"><legend class="sr-only">Co-consul for the new campaign</legend>${options}</fieldset>`;
}

function curated(region) {
  const [personality, successor] = boards[region].appointment;
  return {region, personality, successor};
}

function commission(army, records) {
  const board = boards[army.region];
  const best = records[campaignKey(army)];
  const counsel = featured(army) ? board.counsel : '';
  return `${briefing(board, true)}
    <div class="mandate">${art('regalia wax')}<span>At the close of day 5, <b>${consuls[army.successor].name}</b> inherits the army as you leave it.</span></div>
    ${tablet(army, {brief: true})}
    ${counsel ? `<p class="counsel">${counsel}</p>` : ''}
    ${best ? `<p class="best">${art('medal ' + board.id)}Your best · Day ${best}</p>` : ''}`;
}

function charts(s, records, succession) {
  const count = personalities.length * (succession ? personalities.length - 1 : 1);
  let total = 0;
  const cards = regions.map(region => {
    const board = boards[region];
    const won = Object.keys(records).filter(key =>
      key.startsWith(region + '/') && (key.split('/').length === 3) === succession).length;
    total += won;
    const pair = curated(region);
    const active = succession ? campaignKey(s) === campaignKey(pair) : region === s.region && !s.successor;
    const decorated = succession ? records[campaignKey(pair)] : won === count;
    return button('region-' + region, `
      ${landscape(region)}
      <strong>${board.name}</strong>
      <span class="challenge">${succession ? pairing(pair) : board.challenge}</span>
      <span class="tally">${decorated ? art('medal ' + region) : icon('wreath')}${won} / ${count} <span class="sr-only">campaigns won</span>
        ${active ? '<span>Current</span>' : ''}</span>`,
      {cls: active ? 'chart current' : 'chart'});
  }).join('');
  return `<div class="modes" role="group" aria-label="Campaign type">
      ${mode('classic', 'Classic', !succession)}${mode('succession', art('regalia eagle') + 'Succession', succession)}
    </div>
    <p class="atlas-count">${succession ? 'New consul on day 6' : 'One colleague throughout'} <span>${icon('wreath')}${total} of ${regions.length * count} won</span></p>
    <div class="charts">${cards}</div>`;
}

// Selection is provisional. Only Begin calls onBegin and replaces a save.
// Keep the region and the two offices local to this particular dialog.
export function chooseRegion(s, records, replacing, onBegin) {
  const dialog = document.querySelector('#dialog');
  const control = id => dialog.querySelector(`[data-do="${id}"]`);
  const warning = replacing ? '<p class="replace">A new campaign replaces your orders and dispatches.</p>' : '';
  const focus = id => control(id).focus({preventScroll: true});

  function atlas(succession, returnTo) {
    modal('Campaign atlas', dismiss + charts(s, records, succession),
      button('close', 'Return to map') + (succession ? custom : ''));
    for (const id of ['classic', 'succession']) {
      control(id).onclick = () => atlas(id === 'succession', id);
    }
    for (const region of regions) {
      control('region-' + region).onclick = () => succession ? assignment(region) : classic(region);
    }
    if (succession) {
      const selected = s.successor ? s : curated(s.region);
      const choice = control('custom');
      if (!featured(selected)) choice.classList.add('current');
      choice.onclick = () => customize(selected);
    }
    if (returnTo) focus(returnTo);
  }

  function classic(region) {
    modal('Choose a co-consul', dismiss + '<div class="classic-options">' + classicOptions(s, region, records) + '</div>', warning + back + begin);
    control('regions').onclick = () => atlas(false, 'region-' + region);
    control('reset').onclick = () => onBegin(dialog.querySelector('[name="consul"]:checked').value, region);
    focus('close');
  }

  function assignment(region) {
    const army = curated(region);
    modal('Succession', dismiss + '<div class="assignment">' + commission(army, records) + '</div>' +
      custom, warning + back + begin);
    control('custom').onclick = () => customize(army);
    control('regions').onclick = () => atlas(true, 'region-' + region);
    control('reset').onclick = () => onBegin(army.personality, region, army.successor);
    focus('close');
  }

  function customize(army) {
    const select = (name, label) => `<label>${label}<select name="${name}"></select></label>`;
    modal('Custom campaign', `${dismiss}
      <div class="selection">
        ${select('region', 'Region')}${select('first', 'First consul')}${select('successor', 'Successor')}
      </div>
      <div class="assignment"></div>`, warning + back + begin);
    const [region, first, successor] = dialog.querySelectorAll('select');
    for (const id of regions) region.add(new Option(boards[id].name, id));
    for (const id of personalities) first.add(new Option(consuls[id].name, id));
    region.value = army.region;
    first.value = army.personality;
    const preview = () => {
      dialog.querySelector('.assignment').innerHTML = commission({
        region: region.value, personality: first.value, successor: successor.value
      }, records);
    };
    let previous = first.value;
    function successors(selected) {
      successor.replaceChildren();
      for (const id of personalities) {
        if (id === first.value) continue;
        const best = records[campaignKey({region: region.value, personality: first.value, successor: id})];
        successor.add(new Option(consuls[id].name + (best ? ' ✓' : ''), id));
      }
      successor.value = selected === first.value ? previous : selected;
      previous = first.value;
      preview();
    }
    successors(army.successor);
    successor.onchange = preview;
    region.onchange = first.onchange = () => successors(successor.value);
    control('regions').onclick = () => atlas(true, 'region-' + region.value);
    control('reset').onclick = () => onBegin(first.value, region.value, successor.value);
    region.focus({preventScroll: true});
  }

  atlas(!!s.successor);
}
