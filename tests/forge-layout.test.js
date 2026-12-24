import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forgeLayout, forgeWay } from '../src/forge-layout.js';
import { houseLayout } from '../src/queue-layout.js';
const empty=()=>({work:[],ready:[],scheduled:[],mine:[],blocked:[]});
test('forge matches queue height across widths and slot counts',()=>{for(const width of [360,390,640,860,1280])for(const slots of [4,12,16,40]){const house=empty(),desks={drawn:slots,open:slots};const l=forgeLayout(house,desks,{width});assert.equal(l.height,houseLayout({width,max:slots}).height);}});
test('work seats persist and sixteen cards fit at desktop and phone widths',()=>{for(const width of [390,1280]){const house=empty();house.work=Array.from({length:16},(_,i)=>({id:'worker'+i}));const desks={drawn:16,open:16};const first=forgeLayout(house,desks,{width});assert.equal(first.placed.size,16);house.work.reverse();const second=forgeLayout(house,desks,{width});for(const [id,p] of first.placed)assert.equal(second.placed.get(id).seat,p.seat);}});
// What a hero covers at most, flames included, around its feet: the widest and tallest of the five.
const body=({x,y,scale,flame})=>({left:x-28*scale,right:x+29*scale,top:y-61*scale-18*flame,bottom:y+2}), touch=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
const crew=(work,side)=>({...empty(),work:Array.from({length:work},(_,i)=>({id:'w'+work+i})),...Object.fromEntries(['ready','scheduled','mine','blocked'].map(kind=>[kind,Array.from({length:side},(_,i)=>({id:kind+i}))]))});
test('at work, no hero nor flame reaches a neighbour, and names keep a gap',()=>{for(const width of [336,390,882,1280])for(const [work,slots] of [[6,10],[16,16]])for(const side of [1,2,3]){
 const all=[...forgeLayout(crew(work,side),{drawn:slots,open:slots},{width}).placed.values()], busy=all.filter(p=>p.kind==='work');assert.equal(busy.length,work);
 busy.forEach((a,i)=>busy.slice(i+1).forEach(b=>assert.ok(!touch(body(a),body(b)),`${work} at ${width}: ${JSON.stringify([a,b])}`)));
 const named=all.filter(p=>p.name);named.forEach((a,i)=>named.slice(i+1).forEach(b=>assert.ok(Math.abs(a.y-b.y)>=20||Math.abs(a.x-b.x)>=(a.name+b.name)/2+7,`${work} at ${width}, ${side} aside: ${JSON.stringify([a,b])}`)));
}});
test('one walks from place to place by the crossings and the doors, and out by the green door',()=>{for(const width of [336,882]){
 const {doors,rooms,height}=forgeLayout(crew(6,2),{drawn:8,open:8},{width}), way=(a,b)=>forgeWay(doors,a,b).filter(p=>p.room).map(p=>p.room);
 assert.deepEqual(way('street','ready'),['ready']);assert.deepEqual(way('ready','work'),['work']);assert.deepEqual(way('mine','blocked'),['work','blocked']);assert.deepEqual(way('work','exit'),['exit']);assert.deepEqual(way('scheduled','street'),['ready','street']);assert.deepEqual(way('work','work'),[]);
 for(const from of ['ready','scheduled','work','mine','blocked'])for(const p of forgeWay(doors,from,'exit')){assert.ok(p.x>=0&&p.x<=width&&p.y>=0&&p.y<=height);if(p.room&&p.room!=='exit'){const r=rooms[p.room];assert.ok(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h);}}
}});
