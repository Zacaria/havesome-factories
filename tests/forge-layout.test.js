import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgeLayout } from '../src/forge-layout.js';
import { houseLayout } from '../src/queue-layout.js';
const empty=()=>({work:[],ready:[],scheduled:[],mine:[],blocked:[]});
test('forge matches queue height across widths and slot counts',()=>{for(const width of [360,390,640,860,1280])for(const slots of [4,12,16,40]){const house=empty(),desks={drawn:slots,open:slots};const l=forgeLayout(house,desks,{width});assert.equal(l.height,houseLayout({width,max:slots}).height);}});
test('work seats persist and sixteen cards fit at desktop and phone widths',()=>{for(const width of [390,1280]){const house=empty();house.work=Array.from({length:16},(_,i)=>({id:'worker'+i}));const desks={drawn:16,open:16};const first=forgeLayout(house,desks,{width});assert.equal(first.placed.size,16);house.work.reverse();const second=forgeLayout(house,desks,{width});for(const [id,p] of first.placed)assert.equal(second.placed.get(id).seat,p.seat);}});
