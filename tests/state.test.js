import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stateToHouse } from '../src/state.js';

test('missing state is empty, with unspecified stations', () => {
  const { house, desks } = stateToHouse();
  assert.deepEqual(house,{ready:[],scheduled:[],work:[],mine:[],blocked:[],more:0,done:[]});
  assert.deepEqual(desks,{max:null,blocked:false,open:null,drawn:0});
});
test('maps cards, original references, projects, delivered ids and station counts', () => {
  const card={id:'a',room:'work',project:'shop',title:'Build',activity:'run'};
  const state={cards:[card,{id:'b',room:'elsewhere'}],projects:{shop:{name:'Corner Shop',logo:'data:image/png;base64,aa',colour:'#ffeedd'}},slots:0,closedSlots:3,done:['old'],later:2};
  const {house,desks}=stateToHouse(state);
  assert.equal(house.work.length,1);
  assert.equal(house.work[0].original,card);
  assert.equal(house.work[0].project_slug,'shop');
  assert.equal(house.work[0].project,'Corner Shop');
  assert.equal(house.work[0].logo,'data:image/png;base64,aa');
  assert.equal(house.work[0].colour,'#ffeedd');
  assert.equal(house.more,2);
  assert.deepEqual(house.done,[{id:'old'}]);
  assert.deepEqual(desks,{max:0,blocked:true,open:0,drawn:3});
});
test('disabled optional fields are absent and projects are ignored', () => {
  const {house}=stateToHouse({cards:[{id:'x',room:'ready',title:'Secret',project:'p',activity:'write',about:{private:true}}],projects:{p:{name:'Name'}}},{title:false,project:false,activity:false,about:false});
  const c=house.ready[0];
  for (const field of ['title','project','project_slug','logo','colour','activity','about']) assert.equal(c[field],undefined,field);
});
test('a thinking level is kept only at work, and only when it is 1, 2 or 3',() => {
  const level=(thinking,room='work',options)=>stateToHouse({cards:[{id:'x',room,thinking}]},options).house[room][0].thinking;
  assert.deepEqual([1,2,3].map(n=>level(n)),[1,2,3]);
  for(const bad of [undefined,null,0,4,-1,1.5,'2',NaN,true,{}]) assert.equal(level(bad),undefined,String(bad));
  for(const room of ['ready','scheduled','mine','blocked']) assert.equal(level(3,room),undefined,room);
  assert.equal(level(3,'work',{thinking:false}),undefined);
});
