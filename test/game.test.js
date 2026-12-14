import test from 'node:test';
import assert from 'node:assert/strict';
import {initialState,simulateAction,legal,forecast} from '../src/engine.js';
test('all score nodes can be collected before turn 12',()=>{
 let s=initialState();
 for (const path of [[7,2,1,2],[0,5,10,15,10],[10,11],[5,10,11,12,7],[3,2,7,12,17],[21,22,23,24,19,14,9]]) {
   for(const to of path) {const a={type:'step',to};assert.ok(legal(s,a));s=simulateAction(s,a);}
   if (s.status==='playing')s=simulateAction(s,{type:'end'});
 }
 assert.equal(s.status,'won');assert.equal(s.score,12);
});
test('forecast includes corruption, row-major scar priority, and path tie breaks',()=>{
 const s=initialState(), before=structuredClone(s),f=forecast(s);
 assert.deepEqual(f.path,[7,2,1]);assert.equal(f.state.status,'lost');
 assert.deepEqual(s,before);assert.deepEqual(f.state,simulateAction(s,{type:'end'}));
});
test('a lock blocks both sides and dissolves on next player turn',()=>{
 const s=simulateAction(initialState(),{type:'lock',to:7});
 assert.equal(s.energy,2);assert.equal(legal(s,{type:'step',to:7}),false);
 const f=forecast(s);assert.ok(!f.path.includes(7));
 if(f.state.status==='playing')assert.equal(f.state.lock,null);
});
