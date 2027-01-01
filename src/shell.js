import './style.css';
const app=document.querySelector('#app'), main=app.querySelector('main'), dialog=document.querySelector('#dialog');
export const button=(id,label,opts={}) => '<button type="button" data-do="'+id+'" class="'+(opts.cls||'')+'" '+(opts.disabled?'disabled ':'')+(opts.pressed==null?'':'aria-pressed="'+opts.pressed+'"')+'>'+label+'</button>';
export const stat=(label,value) => '<div><dt>'+label+'</dt><dd>'+value+'</dd></div>';
export const coord=(r,c) => String.fromCharCode(65+c)+(r+1);
export const tile=(type,label='') => '<i aria-hidden="true" class="piece '+type+'">'+label+'</i>';
export const key=(type,name) => '<span>'+tile(type)+name+'</span>';
export function shell({id,title,section,stats,board,legend,tools,message,actions}) {
  render('<div class="masthead"><div class="identity"><span class="mark" aria-hidden="true"><i></i><b></b></span><h1>'+title+'</h1></div>'+button('help','Guide',{cls:'guide'})+'</div>',
    '<dl class="stats">'+stats+'</dl><section class="arena"><div class="boardbar">'+section+'</div><div class="surface">'+board+'</div><div class="legend">'+legend+'</div></section>'+
    '<section class="control">'+tools+'<div class="message" role="status">'+message+'</div><div class="actions">'+actions+'</div></section>');
}

export function render(header,html) {
  const focus=app.contains(document.activeElement)?document.activeElement.dataset.do:null;
  app.querySelector('header').innerHTML=header;
  main.innerHTML=html;
  if (focus) app.querySelector('[data-do="'+CSS.escape(focus)+'"]:not(:disabled)')?.focus({preventScroll:true});
}
export function modal(title,html,footer=button('close','Back to game',{cls:'primary'})) {
  dialog.innerHTML='<h2 id="dialog-title">'+title+'</h2>'+html+'<div class="dialog-actions">'+footer+'</div>';
  dialog.scrollTop=0;
  if (!dialog.open) dialog.showModal();
}
export function close(){dialog.close();}
export function onCommand(fn) {
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]');
    if (!b || b.disabled) return;
    if (b.dataset.do==='close') close();
    else fn(b.dataset.do);
  });
}
export function load(key,initial,version=1,migrate) {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if (saved?.state && saved.version===version) return saved.state;
    if (saved?.state && migrate) return migrate(saved) ?? initial();
  } catch {}
  return initial();
}
export function save(key,state,version=1) {
  try {localStorage.setItem(key,JSON.stringify({version,state}));} catch {modal('Save unavailable','<p>Your browser could not store your progress. You can keep playing in this window.</p>');}
}
export function guide(title,body,more='') {
  modal(title,body,button('new','Restart…')+more+button('close','Play',{cls:'primary'}));
}
export function confirmRestart(extra='') {
  modal('Restart this run?','<p>Your current board and progress will be replaced.</p>',button('close','Keep playing')+button('reset'+extra,'Restart',{cls:'primary'}));
}
export const endCopy=s=>'<strong>'+(s.status==='won'?'Victory':'Defeat')+'</strong> '+s.note;

// Keep iOS edge drags on the board from scrolling the page; guides may scroll.
document.addEventListener('touchmove', event => {
  if (!dialog.open && main.scrollHeight <= main.clientHeight && event.touches.length === 1 && event.cancelable) event.preventDefault();
}, {passive:false});
