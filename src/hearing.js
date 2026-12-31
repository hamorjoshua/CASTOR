import {button, modal} from './shell.js';
import {geography} from './geography.js';
import {colleague} from './consuls.js';
import {dismiss} from './guide.js';
import {coord, expenditure, intention, newCampaign, outcome, place, stores, warning} from './campaign.js';
import {reviewMap} from './map.js';
import {art, icon} from './symbols.js';

const back = button('close', 'Close');
const replay = button('retry', icon('undo') + 'Replay this decision', {cls: 'primary'});

function orderName(s, order) {
  if (order.type === 'end') return 'Hand over to ' + colleague(s).name;
  if (order.type === 'lock') return 'Garrison ' + place(s, order.to);
  return 'March to ' + place(s, order.to);
}

function position(s, path, aims, mark) {
  const figure = (symbol, value, unit) =>
    `<span>${icon(symbol)}${value}<span class="sr-only"> ${unit}</span></span>`;
  return `<figure>
    ${reviewMap(s, path, aims, mark)}
    <figcaption>Army at ${coord(s.p)}
      ${figure('allies', s.score / 3, 'allies')}
      ${figure('grain', s.energy, 'supplies')}
      ${figure('strength', s.hp, 'strength')}
    </figcaption>
  </figure>`;
}

function consequence({before, after, order}, march) {
  if (after.status === 'lost') return outcome(after);
  if (order.type === 'end') {
    const name = colleague(before).name;
    const action = after.hp < before.hp ? 'attacked' : march.path.length ? 'halted' : 'held';
    return `${name} ${action} at ${place(after, after.p)}. Command returned on day ${after.turn}.`;
  }
  const supplies = after.energy === 1 ? '1 supply' : (after.energy || 'no') + ' supplies';
  if (order.type === 'lock') return `The garrison closed the road and left ${supplies} in camp.`;
  const result = after.hp < before.hp ? 'The army lost 2 strength. ' :
    after.score > before.score ? 'The town pledged allegiance. ' : '';
  return `${result}The army reached ${coord(after.p)} with ${supplies}.`;
}

function finding(report) {
  const {before, after, order, number, alternatives, comparisons, mostAllies} = report;
  const march = order.type === 'end'
    ? comparisons.find(c => c.start.personality === before.personality).orders
    : {path: order.type === 'step' ? [order.to] : []};
  const viable = alternatives.filter(a => a.day !== null);
  const lost = alternatives.filter(a => a.day === null);
  const rows = options => options.map(({order, day, next}) => `<li>
    <span>${orderName(before, order)}</span>
    <b>${day !== null ? 'Day ' + day : next.status === 'lost' ? 'Defeat' : 'No win'}</b>
  </li>`).join('');
  return `<div class="evidence">
    ${position(before, march.path, march.aims, order.to)}
    <div class="finding">
      <div class="dateline">Day ${before.turn} · Order ${number}</div>
      <h3>${orderName(before, order)}</h3>
      <p><strong>Victory became impossible here.</strong> ${consequence(report, march)}
        ${after.status === 'playing' ? `Even with perfect orders, the army could secure at most ${mostAllies} of 4 towns.` : ''}</p>
    </div>
    <div class="alternatives">
      <div class="list-heading"><b>Winning alternatives</b><span>Earliest win</span></div>
      <ul>${rows(viable)}</ul>
      ${lost.length ? `<details><summary>Other legal orders (${lost.length})</summary>
        <ul>${rows(lost)}</ul></details>` : ''}
    </div>
  </div>`;
}

function comparison(report, id) {
  const {index, handover, comparisons} = report;
  const {start, orders, day} = comparisons.find(c => c.start.personality === id);
  const {path, supplies, state} = orders;
  const c = colleague(start);
  const when = handover < 0 ? 'If you had handed over instead' :
    handover > index ? 'After your remaining orders that day' : 'At the recorded handover';
  const portraits = comparisons.map(({start: s}) => {
    const name = colleague(s).name;
    return button('compare-' + s.personality, art('portrait ' + s.personality) + name,
      {pressed: s.personality === id});
  }).join('');
  const road = path.length ? [start.p, ...path].map(coord).join(' → ') :
    (start.hp > state.hp ? 'Assault at ' : 'Hold at ') + coord(start.p);
  return `<p class="conditions">${when}, each consul receives the same army. He commands on every even day from then on.</p>
    <div class="comparison" role="group" aria-label="Compare colleagues">${portraits}</div>
    <div class="evidence">
      ${position(start, path, orders.aims)}
      <div class="testimony" role="status">
        <div class="dateline">Day ${start.turn + 1} · ${c.title}</div>
        <h3>${c.name}’s orders</h3>
        <p class="quote">“${intention(start, orders)}”</p>
        <p>${icon('march')}<b>${road}</b></p>
        <p>${icon('grain')}${stores(start, path, supplies)}<br>Used ${expenditure(supplies)}.</p>
        <p>${warning(start, state)}</p>
      </div>
      <div class="judgment ${day === null ? 'adverse' : ''}">
        ${day === null ? icon('warn') + 'No winning continuation' : icon('wreath') + 'Earliest possible victory · Day ' + day}
      </div>
    </div>`;
}

// This dialog is the only entry point to the analysis. No search is started
// for a live game, an unconfirmed loss or even a closed defeat screen.
export function openInquiry(campaign, onReplay) {
  const {army} = campaign;
  if (army.status !== 'lost') return;
  const dialog = document.querySelector('#dialog');
  const heading = `<p class="docket">${geography(army).name} · ${colleague(army).name} · Defeat on day ${army.turn}</p>`;
  const show = (body, actions = back) => modal('Military inquiry',
    dismiss + '<div class="hearing">' + heading + body + '</div>', actions);
  show('<p class="examining" role="status">Examining the orders and every available continuation…</p>');
  const pending = dialog.querySelector('.examining');
  const active = () => dialog.open && pending.isConnected;
  let worker;

  // A native close event is queued. If a new dialog has already opened,
  // leave its contents alone. Clear the old findings and retry handlers
  // before returning to ordinary play.
  dialog.addEventListener('close', function endInquiry() {
    if (active()) return;
    worker?.terminate();
    if (!dialog.open) dialog.replaceChildren();
    dialog.removeEventListener('close', endInquiry);
  });

  function conclude(report) {
    worker?.terminate();
    if (!active()) return;
    if (report.unrecorded) {
      show('<p>The surviving record does not include the last position from which victory was possible. A fresh campaign will record every order.</p>',
        back + button('retry', 'Restart on day 1', {cls: 'primary'}));
      dialog.querySelector('[data-do="retry"]').onclick = () => onReplay(newCampaign(army.personality, army.region));
      return;
    }
    function display(compare, id, focus) {
      const pages = button('finding', 'Last chance', {pressed: !compare}) +
        button('compare', 'Compare consuls', {pressed: compare});
      show(`<div class="inquiry-pages" role="group" aria-label="Inquiry">${pages}</div>
        ${compare ? comparison(report, id) : finding(report)}
        <p class="restitution">Replay restores the army just before order ${report.number} on day ${report.before.turn} with ${colleague(army).name}. Later orders will be discarded.</p>`,
        back + replay);
      const control = name => dialog.querySelector(`[data-do="${name}"]`);
      control('retry').onclick = () => onReplay(report.retry);
      control('finding').onclick = () => display(false, id, 'finding');
      control('compare').onclick = () => display(true, id, 'compare');
      for (const b of dialog.querySelectorAll('.comparison button')) {
        b.onclick = () => display(true, b.dataset.do.slice(8), b.dataset.do);
      }
      control(focus).focus({preventScroll: true});
    }
    display(false, army.personality, 'finding');
  }

  async function fallback() {
    worker?.terminate();
    if (!active()) return;
    try {
      const {investigate} = await import('./inquiry.js');
      if (active()) conclude(investigate(campaign));
    } catch {
      if (active()) show('<p>The inquiry could not be completed. Your orders have been kept. Close this report to try again.</p>');
    }
  }

  try {
    worker = new Worker(new URL('./inquiry-worker.js', import.meta.url), {type: 'module'});
    worker.onmessage = event => conclude(event.data);
    worker.onerror = event => {
      event.preventDefault();
      fallback();
    };
    worker.postMessage(campaign);
  } catch {
    fallback();
  }
}
