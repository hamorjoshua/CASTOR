import {simulateAction, legal, forecast, neighbors, personalities} from './engine.js';
import {render, button, stat, onCommand, close, save, load} from './shell.js';
import {newCampaign, migrate, validCampaign, saveVersion, coord} from './campaign.js';
import {geography, regions} from './geography.js';
import {map, march} from './map.js';
import {fieldGuide, showJournal, chooseRegion, chooseConsul} from './guide.js';
import {icon} from './symbols.js';
import {colleague} from './consuls.js';
import {forecastPanel} from './orders.js';
import {recordVictory, restoreDraft, seal} from './record.js';
import {openInquiry} from './hearing.js';
import './campaign.css';
import './atlas.css';

const saveKey = 'castor.run';
const recordsKey = 'castor.victories';
const pairings = regions.flatMap(region => personalities.map(id => region + '/' + id));
let campaign = load(saveKey, newCampaign, saveVersion, migrate);
if (!validCampaign(campaign)) campaign = newCampaign();
let records = Object.fromEntries(Object.entries(load(recordsKey, () => ({})))
  .filter(([key, day]) => pairings.includes(key) && Number.isInteger(day) && day > 0 && day <= 11));
let draft = restoreDraft(campaign);
let mode = 'step';
let handingOver = false;

const header = s => `<header>
  <h1><span>Two Consuls<small>${geography(s).name}</small></span></h1>
  <nav aria-label="Campaign">
    ${button('new', icon('map') + '<span>Campaigns</span>' + icon('down'), {cls: 'roster'})}
    ${button('journal', icon('scroll') + '<span>Dispatches</span>')}
    ${button('help', icon('book') + '<span>Field guide</span>')}
  </nav>
</header>`;

function resources(s) {
  const resource = (name, label, value, total) => stat(icon(name) + label,
    `${value}<small> / ${total}</small>`);
  return `<dl class="resources">
    ${resource('allies', 'Allies', s.score / 3, 4)}
    ${resource('grain', 'Supplies', s.energy, 6)}
    ${resource('strength', 'Strength', s.hp, 6)}
  </dl>`;
}

function controls(s) {
  if (campaign.army.status === 'lost') {
    return `<div class="choices aftermath">
      ${button('new', 'New campaign')}
      ${button('inquiry', icon('scales') + 'Military inquiry', {cls: 'primary'})}
    </div>`;
  }
  if (campaign.army.status === 'won') {
    const best = records[s.region + '/' + s.personality];
    return `<div class="honours">
      <p class="best">${icon('wreath')}Your best · Day ${best}
        <span>${Object.keys(records).length} of ${pairings.length} campaigns won</span></p>
      ${button('new', icon('map') + 'New campaign', {cls: 'primary'})}
    </div>`;
  }
  const done = s.status !== 'playing';
  const canGarrison = neighbors(s.p, s).some(to => legal(s, {type: 'lock', to}));
  const tool = (name, label, symbol, cost, disabled) => button(name,
    `${icon(symbol)}${label}<span class="cost">${cost}${icon('grain')}<span class="sr-only"> ${cost === 1 ? 'supply' : 'supplies'}</span></span>`,
    {pressed: mode === name, disabled});
  let hint = mode === 'step' ? 'Choose a marked square to march.' : 'Choose a marked square to garrison.';
  if (done) hint = 'Confirm the result or undo your last order.';
  else if (!s.energy) hint = 'Stores empty. Hand over or undo an order.';
  else if (s.lock !== null) hint = `Garrison at ${coord(s.lock)} until command returns.`;
  else if (s.score && mode === 'step') hint = `${s.score / 3} of 4 towns secured. Choose a marked square.`;
  return `<div class="commands">
    <div class="choices">
      ${tool('step', 'March', 'march', 1, done || !s.energy)}
      ${tool('lock', 'Garrison', 'garrison', 2, !canGarrison)}
    </div>
    <p class="hint">${hint}</p>
    <div class="seal">
      ${button('undo', icon('undo') + 'Undo', {disabled: draft.length === 1})}
      ${button('commit', (done ? 'Confirm result' : 'Hand over command') + icon('arrow'), {cls: 'primary'})}
    </div>
  </div>`;
}

function draw() {
  const s = draft.at(-1);
  const orders = forecast(s);
  const command = s.status === 'playing' ? 'Your command' : 'Campaign ended';
  render(`${header(s)}
    <div class="campaign">
      <section class="overview">
        <div class="day"><h2>${icon('sun')}Day ${s.turn} <small>of 12</small></h2><span>${command}</span></div>
        <p class="objective">${s.status === 'playing' ? 'Secure all four towns before the season ends.' : 'The Senate has received the final report.'}</p>
        ${resources(s)}
      </section>
      ${map(s, mode, orders.path, orders.aims)}
      <div class="report" role="status">${forecastPanel(s, orders)}</div>
      ${controls(s)}
    </div>`);
}

function rememberVictory() {
  const next = recordVictory(records, campaign.army);
  if (next === records) return;
  records = next;
  save(recordsKey, records);
}

function store(next) {
  campaign = next;
  draft = restoreDraft(next);
  mode = 'step';
  save(saveKey, next, saveVersion);
  rememberVictory();
}

async function commit(s) {
  const orders = s.status === 'playing' ? forecast(s) : null;
  store(seal(campaign, draft, orders));
  if (!orders) return draw();
  handingOver = true;
  const board = document.querySelector('.campaign');
  board.inert = true;
  board.querySelector('.day').innerHTML = `<h2>${icon('sun')}Day ${s.turn + 1} <small>of 12</small></h2><span>${colleague(s).name}’s command</span>`;
  board.querySelector('.standard').classList.add('consul');
  board.querySelector('.art.portrait').classList.add('advance');
  try {
    await march(s.p, orders.path);
  } finally {
    handingOver = false;
    draw();
  }
}

onCommand(async id => {
  if (handingOver) return;
  const s = draft.at(-1);
  if (id === 'help') return fieldGuide(s);
  if (id === 'journal') return showJournal(campaign.journal, campaign.army);
  if (id === 'new') return chooseRegion(s, records);
  if (id.startsWith('region-')) {
    const region = id.slice(7);
    if (!regions.includes(region)) return;
    const replacing = draft.length > 1 || campaign.journal.length > 0 || s.turn > 1;
    return chooseConsul(s, region, replacing, records);
  }
  if (id === 'inquiry' && campaign.army.status === 'lost') {
    return openInquiry(campaign, retry => {
      close();
      store(retry);
      draw();
    });
  }
  if (id === 'reset') {
    const region = document.querySelector('#dialog .candidates').dataset.region;
    const selected = document.querySelector('#dialog [name="consul"]:checked').value;
    close();
    store(newCampaign(selected, region));
  } else if (id === 'step' || id === 'lock') {
    mode = id;
  } else if (id === 'undo' && draft.length > 1) {
    draft.pop();
    mode = 'step';
  } else if (id === 'commit' && campaign.army.status === 'playing') {
    return commit(s);
  } else if (id.startsWith('cell-')) {
    const action = {type: mode, to: Number(id.slice(5))};
    if (legal(s, action)) {
      draft.push(simulateAction(s, action));
      mode = 'step';
    }
  } else return;
  draw();
});
rememberVictory();
draw();
