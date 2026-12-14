import {initialState,simulateAction,legal,forecast,chargers,walls} from './engine.js';
import {shell,button,stat,tile,key,coord,guide,onCommand,confirmRestart,close,save,load,endCopy} from './shell.js';
const saveKey='castor.run';
let state=load(saveKey,initialState), draft=[state], mode='step';
const label=p=>coord(Math.floor(p/5),p%5);
function route(p,path) {
  if (!path.length) return '';
  const xy=n=>[(n%5+.5)*20,(Math.floor(n/5)+.5)*20];
  const [x,y]=xy(path.at(-1));
  return '<svg class="path" viewBox="0 0 100 100" aria-hidden="true"><polyline points="'+[p,...path].map(n=>xy(n).join(',')).join(' ')+'" fill="none" stroke="var(--target)" stroke-width="1.5" stroke-dasharray="2 2"/><circle cx="'+x+'" cy="'+y+'" r="4.4" fill="none" stroke="var(--target)" stroke-width="1.1"/></svg>';
}
function draw() {
  const s=draft.at(-1), f=forecast(s), danger=f.state.status==='lost', hp=s.hp-f.state.hp;
  const cells=Array.from({length:25},(_,p)=>{
    const i=chargers.indexOf(p);
    const kind=walls.includes(p)?'wall':s.lock===p?'lock':s.scars.includes(p)?'scar':s.goals.includes(p)?'goal':i!==-1?'charge':'empty';
    const valid=legal(s,{type:mode,to:p});
    return '<button data-do="cell-'+p+'" aria-label="'+label(p)+' '+kind+(p===s.p?' vessel':'')+'" '+(!valid?'disabled':'')+' class="cell '+kind+(walls.includes(p)?' blocked':'')+(p===s.p?' occupied':'')+(valid?' potential':'')+'">'+
      (kind==='empty'?'':tile(kind+(i!==-1 && s.cd[i]?' dormant':'')))+(i!==-1&&s.cd[i]?'<small class="piece-label">'+s.cd[i]+'</small>':'')+(p===s.p?tile('vessel'):'')+'</button>';
  }).join('');
  const msg=s.status!=='playing'?endCopy(s):'<strong>Handoff.</strong> '+(danger?(f.state.goals.length<s.goals.length?'A score node will be corrupted.':f.state.hp===0?'The vessel will lose its last integrity.':'The turn limit will expire.'):hp?'Vessel loses '+hp+' integrity at '+label(f.state.p)+'.':'Vessel ends at '+label(f.state.p)+' safely.')+' '+(mode==='lock'?'Tap an outlined empty cell to place a lock.':'Tap an outlined cell to step.');
  shell({title:'Symbiosis',section:'<span>Shared vessel</span><strong>Turn '+s.turn+' / 12</strong>',
    stats:stat('Score',s.score+'<small> / 12</small>')+stat('Energy',s.energy+'<small> / 6</small>')+stat('Integrity',s.hp+'<small> / 6</small>'),
    board:'<div class="grid" style="--cols:5;--rows:5">'+cells+route(s.p,f.path)+'</div>',
    legend:key('vessel','Vessel')+key('goal','Score')+key('charge','Charge')+key('scar','Scar'),
    tools:'<div class="tools">'+button('step','Step · 1',{pressed:mode==='step',disabled:s.status!=='playing'})+button('lock','Lock · 2',{pressed:mode==='lock',disabled:s.lock!==null || s.energy<2 || s.status!=='playing'})+'</div>',
    message:msg,actions:state.status!=='playing'?button('new','Play again',{cls:'primary'}):button('undo','Undo',{disabled:draft.length===1})+button('commit',s.status==='playing'?'Commit handoff':'Commit result',{cls:'primary'})});
}
onCommand(id=>{
  const s=draft.at(-1);
  if (id==='help') return guide('Symbiosis','<p>Collect all four rings before turn 12. You and the automaton take turns moving the same square and spending the same energy.</p><p>Step through outlined cells for 1 energy each. A diamond recharges you by 3 while a triangle costs 2 integrity. A lock costs 2 and blocks one empty neighbor during the handoff.</p><p>The dashed line shows the automaton’s exact route if you hand off now. It gains 1 energy, seeks the nearest scar, and corrupts any score node it enters. Losing a score node ends the run. Each new player turn adds 2 energy.</p><p>Undo steps freely until you commit the handoff.</p>');
  if (id==='new') return confirmRestart();
  if (id==='reset') {state=initialState();draft=[state];mode='step';close();save(saveKey,state);}
  else if (id==='step'||id==='lock') mode=id;
  else if (id==='undo' && draft.length>1) {draft.pop();mode='step';}
  else if (id==='commit') {state=s.status==='playing'?forecast(s).state:s;draft=[state];mode='step';save(saveKey,state);}
  else if (id.startsWith('cell-')) {const a={type:mode,to:Number(id.slice(5))};if (legal(s,a)) {draft.push(simulateAction(s,a));mode='step';}}
  draw();
});
draw();
