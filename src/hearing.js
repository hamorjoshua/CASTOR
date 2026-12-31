import {button, modal} from './shell.js';
import {geography} from './geography.js';
import {commander, transferDay} from './engine.js';
import {colleague, consuls} from './consuls.js';
import {dismiss} from './roster.js';
import {pairing} from './appointments.js';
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
    ? comparisons.find(c => c.start.personality === commander(before)).orders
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
      ${report.succession ? `<p class="opinion">${verdict(report)}</p>` : ''}
      <div class="list-heading"><b>Winning alternatives</b><span>Earliest win</span></div>
      <ul>${rows(viable)}</ul>
      ${lost.length ? `<details><summary>Other legal orders (${lost.length})</summary>
        <ul>${rows(lost)}</ul></details>` : ''}
    </div>
  </div>`;
}

function verdict({before, index, succession}) {
  const {point, retainedDay, scheduledDay} = succession;
  const original = consuls[before.personality].name;
  const successor = consuls[before.successor].name;
  if (point === index) {
    return retainedDay === null
      ? `This order left no way to win, even if ${original} stayed.`
      : `Keeping ${original} would have allowed victory on day ${retainedDay}. With ${successor} appointed, this order closed the last path to victory.`;
  }
  // Once the armies diverge, do not pretend the later order was available
  // to both. Compare their prospects at the actual transfer instead.
  if (retainedDay === null) return `Keeping ${original} on day 5 would have ruled out victory. With ${successor}, a day ${scheduledDay} win was still possible.`;
  const timing = retainedDay < scheduledDay ? `${original} could have won sooner.` :
    retainedDay > scheduledDay ? `${successor} could have won sooner.` : 'The earliest victory was the same.';
  return `Both consuls left a way to win after the day 5 handover. ${timing}`;
}

function appointmentReview(report) {
  const {before, index, succession} = report;
  const {point, first, held, heldDay, unavailable} = succession;
  const original = consuls[before.personality].name;
  const successor = consuls[before.successor].name;
  const value = day => day === null ? '<td class="impossible">No win</td>' : `<td>Day ${day}</td>`;
  const row = (label, {scheduledDay, retainedDay}) =>
    `<tr><th scope="row">${label}</th>${value(scheduledDay)}${value(retainedDay)}</tr>`;
  const label = point === index ? `Day ${before.turn} · Order ${report.number}` : 'Day 5 handover';
  const decision = row(label, succession);
  const opening = first ? row('Day 1 handover', first) : '';
  // A decisive day-one handover is the opening itself. If a march or
  // garrison lost the last chance earlier that day, show it first.
  const rows = before.turn > 1 ? opening + decision :
    report.order.type === 'end' ? decision : decision + opening;
  const prospects = heldDay === null ? 'No continuation could win.' : `Victory was still possible on day ${heldDay}.`;
  let replay;
  if (unavailable) {
    replay = `On day ${held.turn} his army stood at ${coord(held.p)}. The order “${orderName(held, unavailable)}” was no longer legal. The comparison stops here. ${prospects}`;
  } else if (held.status === 'playing') {
    replay = `His army survived the recorded orders and stood at ${coord(held.p)} on day ${held.turn}. ${prospects}`;
  } else {
    replay = `${held.status === 'won' ? 'Victory' : 'Defeat'} on day ${held.turn}. ${outcome(held)}`;
  }
  return `<section class="appointment-review">
    <p class="opinion">${verdict(report)}</p>
    <table>
      <caption>Earliest victory after the same orders</caption>
      <thead><tr><th scope="col">Through</th><th scope="col">Appoint ${successor}</th><th scope="col">Keep ${original}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p>${point === index
      ? 'Each column allows any legal orders after the named decision.'
      : 'From day 6 the two armies can take different roads. Their last common handover was on day 5.'}</p>
    <h3>Following your orders with ${original}</h3>
    <p>${replay}</p>
  </section>`;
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
  const later = report.before.successor && start.turn + 1 < transferDay
    ? `${consuls[report.before.successor].name} commands from day 6 as scheduled.`
    : 'He commands on every even day from then on.';
  return `<p class="conditions">${when}, each consul receives the same army. ${later}</p>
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
  const names = army.successor ? pairing(army) : colleague(army).name;
  const heading = `<div class="docket">${art('regalia tribunal')}${geography(army).name} · ${names} · Defeat on day ${army.turn}</div>`;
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
      dialog.querySelector('[data-do="retry"]').onclick = () => onReplay(newCampaign(army.personality, army.region, army.successor));
      return;
    }
    function display(page, id, focus = page) {
      const pages = button('finding', 'Last chance', {pressed: page === 'finding'}) +
        (report.succession ? button('succession-review', 'Succession', {pressed: page === 'succession-review'}) : '') +
        button('compare', report.succession ? 'Consuls' : 'Compare consuls', {pressed: page === 'compare'});
      const body = page === 'compare' ? comparison(report, id) :
        page === 'succession-review' ? appointmentReview(report) : finding(report);
      const restored = report.succession ? `The schedule stays ${names}.` : `${colleague(army).name} remains your colleague.`;
      show(`<div class="inquiry-pages" role="group" aria-label="Inquiry">${pages}</div>
        ${body}
        <p class="restitution">Replay restores the army just before order ${report.number} on day ${report.before.turn}. ${restored} Later orders will be discarded.</p>`,
        back + replay);
      const control = name => dialog.querySelector(`[data-do="${name}"]`);
      control('retry').onclick = () => onReplay(report.retry);
      for (const b of dialog.querySelectorAll('.inquiry-pages button')) {
        b.onclick = () => display(b.dataset.do, id);
      }
      for (const b of dialog.querySelectorAll('.comparison button')) {
        b.onclick = () => display('compare', b.dataset.do.slice(8), b.dataset.do);
      }
      control(focus).focus({preventScroll: true});
    }
    display('finding', commander(report.before));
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
