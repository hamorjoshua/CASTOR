import {simulateAction, legal, forecast, neighbors} from './engine.js';
import {render, button, stat, onCommand, modal, close, save, load} from './shell.js';
import {newCampaign, migrate, saveVersion, dispatches, stages, coord, stores, warning, outcome} from './campaign.js';
import {map, march} from './map.js';
import {fieldGuide, showJournal} from './guide.js';
import {art, icon} from './symbols.js';
import playerPortrait from './art/player.webp';
import './campaign.css';

const saveKey = 'castor.run';
let campaign = load(saveKey, newCampaign, saveVersion, migrate);
let draft = [campaign.army];
let mode = 'step';
let handingOver = false;

const header = `<header>
  <h1>Two Consuls</h1>
  <nav aria-label="Campaign records">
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

function forecastPanel(s, orders) {
  if (s.status !== 'playing') {
    return `<section class="orders result">
      <h3>${s.status === 'won' ? 'Victory' : 'Defeat'}</h3>
      <p>${outcome(s)}</p>
    </section>`;
  }
  const {state: next, path} = orders;
  const danger = next.status === 'lost' || s.hp > next.hp;
  const plan = path.length ? `He marches ${stages(path.length)} to ${coord(next.p)}.` :
    (s.hp > next.hp ? `Assault at ${coord(s.p)} · 0 stages` : `Hold at ${coord(s.p)} · 0 stages`);
  return `<section class="orders">
    <div class="forecast">
      ${art('portrait')}
      <div>
        <h3>Vellor’s orders <span>Day ${s.turn + 1}</span></h3>
        <p class="plan">${plan}</p>
        <p class="stores">${icon('grain')}${stores(s, path)}</p>
        <span class="sr-only">Route: ${[s.p, ...path].map(coord).join(' to ')}</span>
      </div>
      <img class="portrait player" src="${playerPortrait}" alt="You, the consul in white">
    </div>
    <p class="verdict ${danger ? 'danger' : ''}">${icon(danger ? 'warn' : 'tick')}${warning(s, next)}</p>
  </section>`;
}

function controls(s) {
  if (campaign.army.status !== 'playing') {
    return button('new', 'New campaign', {cls: 'primary'});
  }
  const done = s.status !== 'playing';
  const canGarrison = neighbors(s.p).some(to => legal(s, {type: 'lock', to}));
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
  render(`${header}
    <div class="campaign">
      <section class="overview">
        <div class="day"><h2>${icon('sun')}Day ${s.turn} <small>of 12</small></h2><span>${command}</span></div>
        <p class="objective">${s.status === 'playing' ? 'Secure all four towns before the season ends.' : 'The Senate has received the final report.'}</p>
        ${resources(s)}
      </section>
      ${map(s, mode, orders.path)}
      <div class="report" role="status">${forecastPanel(s, orders)}</div>
      ${controls(s)}
    </div>`);
}

function store(next) {
  campaign = next;
  draft = [next.army];
  mode = 'step';
  save(saveKey, next, saveVersion);
}

async function commit(s) {
  const orders = s.status === 'playing' ? forecast(s) : null;
  const journal = [...campaign.journal, ...dispatches(draft, orders)];
  store({army: orders?.state ?? s, journal});
  if (!orders) return draw();
  handingOver = true;
  const board = document.querySelector('.campaign');
  board.inert = true;
  board.querySelector('.day').innerHTML = `<h2>${icon('sun')}Day ${s.turn + 1} <small>of 12</small></h2><span>Vellor’s command</span>`;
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
  if (id === 'help') return fieldGuide();
  if (id === 'journal') return showJournal(campaign.journal, campaign.army);
  if (id === 'new') {
    return modal('New campaign?', '<p>The current campaign and its dispatches will be replaced.</p>',
      button('close', 'Cancel') + button('reset', 'Begin', {cls: 'primary'}));
  }
  if (id === 'reset') {
    close();
    store(newCampaign());
  } else if (id === 'step' || id === 'lock') {
    mode = id;
  } else if (id === 'undo' && draft.length > 1) {
    draft.pop();
    mode = 'step';
  } else if (id === 'commit') {
    return commit(s);
  } else if (id.startsWith('cell-')) {
    const action = {type: mode, to: Number(id.slice(5))};
    if (legal(s, action)) {
      draft.push(simulateAction(s, action));
      mode = 'step';
    }
  }
  draw();
});
draw();
