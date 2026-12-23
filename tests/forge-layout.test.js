import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgeLayout } from '../src/forge-layout.js';

test('forge retains stations and reports crowded work and waiting rooms', () => {
  const card = id => ({id});
  const house = {work:Array.from({length:18},(_,i)=>card('w'+i)),ready:Array.from({length:7},(_,i)=>card('r'+i)),mine:[],blocked:[]};
  const first=forgeLayout(house,true);
  assert.equal(first.placed.get('w5').seat,5);
  assert.equal(first.chips.find(c=>c.kind==='work').items.length,2);
  assert.equal(first.chips.find(c=>c.kind==='ready').items.length,4);
  house.work=[house.work[5],house.work[6]];
  const second=forgeLayout(house,true);
  assert.equal(second.placed.get('w5').seat,5);
  assert.equal(second.placed.get('w6').seat,6);
});
