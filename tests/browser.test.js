import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, show, fixture } from './page.js';
let browser;
before(async()=>{browser=await launch();});
after(async()=>{await browser?.close();});
const withPage = async (options, fn) => {const p=await open(browser,options); try {await fn(p);} finally {await p.finish();}};
const waitScene = p => p.locator('.house-plan, .forge-stage canvas').first().waitFor();
const waitForge = p => p.locator('.forge-stage').waitFor().then(()=>p.waitForFunction(()=>{const root=document.querySelector('#root').shadowRoot || document; const d=root.querySelector('.forge-stage')?.dataset; return d?.walking==='0' && d?.leaving==='0';},null,{timeout:10000}));
const fits = p => p.locator('.hsf').evaluate(e=>e.scrollWidth<=e.clientWidth && e.getBoundingClientRect().right<=innerWidth+.5);
const feet = p => p.locator('.forge-bot').evaluateAll(all=>Object.fromEntries(all.map(e=>[e.dataset.key.split('\0').at(-1),[parseFloat(e.style.left)*6.4,parseFloat(e.style.top)*4]])));
const dist = (a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const apart = async locator => locator.evaluateAll(els=>{const boxes=els.map(e=>e.getBoundingClientRect());return boxes.every((a,i)=>boxes.slice(i+1).every(b=>a.right<=b.left+.5||b.right<=a.left+.5||a.bottom<=b.top+.5||b.bottom<=a.top+.5));});
const finger = async locator => {const boxes=await locator.evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]}));assert.ok(boxes.length);assert.ok(boxes.every(([w,h])=>w>=44 && h>=44),JSON.stringify(boxes));};

for (const width of [1280,390]) {
 test(`queue layout, motion and identity ${width}`,async()=>withPage({width},async p=>{
  const state=fixture(); state.closedSlots=2;
  await p.evaluate(state=>{window.state=state;window.show({state,onCard:c=>window.calls.push(c===window.state.cards.find(x=>x.id===c.id))});},state);
  await p.locator('.house-plan').waitFor();
  for(const [kind,count] of [['work',7],['ready',2],['mine',2],['blocked',1],['scheduled',width===390?4:6]]) assert.equal(await p.locator('.house-bot.is-'+kind).count(),count,kind); assert.match(await p.locator('.label-scheduled').innerText(),/6/);
  assert.equal(await p.locator('.plan-desk').count(),14); assert.match(await p.locator('.label-office').innerText(),/7\/12/); assert.match(await p.locator('.label-scheduled').innerText(),/\+3/); assert.ok(await fits(p));
  const gestures=await p.locator('.house .b-arm,.house .b-head').evaluateAll(els=>els.flatMap(e=>e.getAnimations()).map(a=>a.effect.getComputedTiming()).map(x=>[x.duration,x.iterations])); assert.ok(gestures.length>10); assert.ok(gestures.every(([ms,n])=>ms>=400 && n===Infinity));
  await p.locator('.house-bot.is-work').first().click(); assert.deepEqual(await p.evaluate(()=>window.calls),[true]);
  await p.evaluate(()=>window.show({...window.props,big:true})); await finger(p.locator('button.house-bot'));
 }));
 test(`forge scene, canvas, logos and sizing ${width}`,async()=>withPage({width},async p=>{
  await show(p,{factory:'forge',state:fixture(),onCard:()=>{}}); await p.locator('.forge-stage canvas').waitFor(); await waitForge(p);
  for(const [kind,count] of [['work',7],['ready',2],['mine',2],['blocked',1]]) assert.equal(await p.locator('.forge-bot.is-'+kind).count(),count);
  assert.match(await p.locator('.forge-total-work').innerText(),/7\/12/); assert.match(await p.locator('.forge-total-scheduled').innerText(),/\+3/); assert.ok(await fits(p));
  const logos=await p.locator('.forge-logo').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),b=[...document.querySelectorAll('.forge-bot')].find(x=>x.dataset.key===e.dataset.key).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,dx:Math.abs(r.x+r.width/2-b.x-b.width/2)}}));
  assert.ok(logos.length===12 && logos.every(x=>x.w>=24&&x.dx<=1),JSON.stringify(logos)); assert.ok(logos.every((a,i)=>logos.slice(i+1).every(b=>a.x+a.w<=b.x+.5||b.x+b.w<=a.x+.5||a.y+a.h<=b.y+.5||b.y+b.h<=a.y+.5)));
  const canvas=p.locator('canvas'); await p.waitForFunction(()=>{const c=document.querySelector('canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;return d.every((v,i)=>i%4!==3||v===255)});
  const first=await canvas.evaluate(c=>c.toDataURL()); await p.waitForFunction(first=>document.querySelector('canvas').toDataURL()!==first,first);
  await p.locator('.forge').evaluate(e=>e.style.display='none'); await p.waitForTimeout(300); const still=await canvas.evaluate(c=>c.toDataURL()); await p.waitForTimeout(500); assert.equal(await canvas.evaluate(c=>c.toDataURL()),still);
  await p.locator('.forge').evaluate(e=>e.style.display=''); await p.waitForFunction(still=>document.querySelector('canvas').toDataURL()!==still,still);
  await p.evaluate(()=>window.show({...window.props,big:true})); await finger(p.locator('button.forge-bot'));
 }));
 test(`forge crowded and enlarged ${width}`,async()=>withPage({width},async p=>{
  const cards=[]; for(const [room,n] of [['work',41],['ready',22],['mine',9],['blocked',8]]) for(let i=0;i<n;i++) cards.push({id:room+i,room,title:room+i,project:'p'+i%4});
  await show(p,{factory:'forge',state:{slots:64,cards,projects:fixture().projects},onCard:()=>{},onMore:()=>{}}); await p.locator('.forge-stage').waitFor();
  assert.deepEqual(await p.locator('.forge-more').allInnerTexts(),width===390?['+25','+19','+7','+7']:['+25','+17','+6','+6']); await waitForge(p); assert.ok(await apart(p.locator('button.forge-bot,button.forge-more'))); assert.ok(await fits(p));
  await p.locator('.forge-more.more-ready').click(); assert.equal((await p.evaluate(()=>window.calls)).at(-1).key,'onMore'); await p.evaluate(()=>{window.calls=[];window.show({...window.props,big:true})}); assert.equal(await p.locator('.house-rest li').count(),54); await waitForge(p); await finger(p.locator('button.forge-bot')); assert.ok(await apart(p.locator('button.forge-bot'))); await p.locator('.house-rest button').first().click(); assert.equal((await p.evaluate(()=>window.calls)).length,1);
 }));
}

test('queue delivery travels and an answer returns to work',async()=>withPage({},async p=>{
 await p.evaluate(state=>{window.state=state;window.show({state,onCard:()=>{}})},fixture()); await p.locator('.house-plan').waitFor(); await p.waitForFunction(()=>document.querySelector('.house').clientWidth>0); await p.waitForTimeout(100);
 await p.evaluate(()=>{const s=window.state; s.cards=s.cards.filter(c=>c.id!=='w0').map(c=>c.id==='m0'?{...c,room:'work'}:c); s.done=['w0'];window.show({...window.props,state:{...s}})});
 const leaver=p.locator('.house-leaver.delivered'); await leaver.waitFor(); assert.equal(await p.locator('.house-bot.is-work.moving').count(),1); const x=await leaver.evaluate(e=>e.getBoundingClientRect().x); await p.waitForTimeout(1500); assert.ok((await leaver.evaluate(e=>e.getBoundingClientRect().x))-x>100); await leaver.waitFor({state:'detached',timeout:7000});
}));

test('forge project selection and provided colours',async()=>withPage({},async p=>{
 await show(p,{factory:'forge',state:fixture(),onCard:()=>{}}); await waitForge(p);
 const one=p.locator('.forge-logo[aria-label^="Project 1,"]').first(), other=p.locator('.forge-logo[aria-label^="Project 0,"]').first();
 assert.equal(await other.evaluate(e=>getComputedStyle(e).borderColor),'rgb(232, 86, 92)');
 const ring=async(id,logo)=>{const [x,y]=(await feet(p))[id],rgb=(await logo.evaluate(e=>getComputedStyle(e).borderColor)).match(/\d+/g).map(Number);return p.locator('canvas').evaluate((c,[x,y,rgb])=>Math.min(...[3,4,5,6].map(d=>{const v=c.getContext('2d').getImageData(Math.round(x),Math.round(y)+d,1,1).data;return Math.hypot(v[0]-rgb[0],v[1]-rgb[1],v[2]-rgb[2])})),[x,y,rgb]);};
 assert.ok(await ring('w0',other)<60); await one.click(); await p.waitForTimeout(200); assert.equal(await one.getAttribute('aria-pressed'),'true'); assert.ok(await ring('w0',other)>90); assert.ok(await ring('w1',one)<60);
 await p.locator('.forge-picked').click(); assert.equal(await one.getAttribute('aria-pressed'),'false'); assert.ok(await one.evaluate(e=>e===document.activeElement));
}));

test('forge movement preserves stations, enters left and delivers without teleporting',async()=>withPage({},async p=>{
 await p.evaluate(state=>{window.state=state; window.show({factory:'forge',state,onCard:()=>{}})},fixture()); await waitForge(p); const before=await feet(p);
 await p.evaluate(()=>{window.track=[]; const step=()=>{window.track.push(Object.fromEntries([...document.querySelectorAll('.forge-bot[style]')].map(e=>[e.dataset.key.split('\0').at(-1),[parseFloat(e.style.left)*6.4,parseFloat(e.style.top)*4]]))); window.raf=requestAnimationFrame(step)};step();const s=window.state;s.cards=s.cards.filter(c=>c.id!=='w0').map(c=>c.id==='r0'?{...c,room:'work'}:c.id==='m0'?{...c,room:'blocked'}:c);s.cards.push({id:'new',room:'ready',title:'New'});s.done=['w0'];window.show({...window.props,state:{...s}})});
 await p.waitForFunction(()=>document.querySelector('.forge-stage')?.dataset.leaving==='1'); await p.waitForTimeout(400); assert.ok((await feet(p)).new[0]<30); const after=await (waitForge(p).then(()=>feet(p))); const track=await p.evaluate(()=>{cancelAnimationFrame(window.raf);return window.track});
 for(const id of Object.keys(after)) for(let i=1;i<track.length;i++) if(track[i][id]&&track[i-1][id]) assert.ok(dist(track[i][id],track[i-1][id])<45,'teleport '+id);
 assert.equal(after.w0,undefined); assert.ok(after.w1[1]===before.w1[1] && Math.abs(after.w1[0]-before.w1[0])<=41); assert.ok(after.r0[1]<280); assert.ok(after.m0[0]>before.m0[0]+50 && after.m0[1]>300);
}));

test('forge closed stations and closing workers',async()=>withPage({},async p=>{
 const s=fixture();s.slots=5;s.closedSlots=11;await show(p,{factory:'forge',state:s,onCard:()=>{}});await p.locator('.forge-stage').waitFor();assert.equal(await p.locator('.forge-off').count(),9);assert.equal(await p.locator('.forge-bot.closes[aria-label*="closes after this card"]').count(),2);
}));

test('sprite failure reports once and retry restores forge',async()=>withPage({failImages:true},async p=>{
 await p.evaluate(state=>window.show({factory:'forge',state,onError:e=>window.errors.push(e instanceof Error)}),fixture()); await p.locator('[role=alert]').waitFor(); assert.match(await p.locator('[role=alert]').innerText(),/could not load/i);assert.deepEqual(await p.evaluate(()=>window.errors),[true]);assert.ok(await p.locator('.house-plan').count());
 await p.evaluate(()=>{window.loaded=0;window.Image=class extends window.RealImage {constructor(){super();this.addEventListener('load',()=>window.loaded++);}}});await p.locator('.house-retry').click();await p.locator('.forge-stage canvas').waitFor();await p.waitForFunction(()=>window.loaded===7);assert.equal(await p.locator('[role=alert]').count(),0);assert.deepEqual(await p.evaluate(()=>window.errors),[true]);
}));

for(const width of [1280,390]) for(const factory of ['queue','forge']) test(`minimal contract ${factory} ${width}`,async()=>withPage({width},async p=>{
 await show(p,{});await waitScene(p);assert.ok(await p.locator('.house-plan').count());
 const cards=['ready','scheduled','work','mine','blocked','unknown'].map((room,i)=>({id:String(i),room}));await show(p,{factory,state:{cards}});await waitScene(p);assert.equal(await p.locator('.house-bot, .forge-bot').count(),factory==='queue'?5:4);assert.equal(await p.locator('button').count(),0);assert.doesNotMatch(await p.locator('.hsf').innerText(),/\?|undefined|null|NaN/);
 const rich={cards:[{id:'one',room:'work',project:'p',title:'Secret',stale:true}],projects:{p:{name:'Project'}}};if(factory==='forge'){await show(p,{factory:'queue'});await p.locator('.house-plan').waitFor();} await show(p,{factory,state:rich,options:{project:false,title:false}});if(factory==='forge') await waitForge(p); else await p.waitForTimeout(100);const html=await p.locator('.hsf').innerHTML();await show(p,{factory,state:{cards:[{id:'one',room:'work',stale:true}]}});await p.waitForTimeout(100);assert.equal(await p.locator('.hsf').innerHTML(),html);
 await show(p,{factory:'unknown',state:{cards:[]},labels:{workOf:'Working {count} of {slots}'}});await p.locator('.house-plan').waitFor();await show(p,{factory:'unknown',state:{slots:3,cards:[{id:'1',room:'work'}]},labels:{workOf:'Working {count} of {slots}'}});assert.match(await p.locator('.label-office').innerText(),/Working 1 of 3/);
}));

for (const factory of ['queue','forge']) {
 const cards=[{id:'a',room:'work',title:'First',about:{name:'Example',url:'https://example.com/'}},{id:'b',room:'work',title:'Second'}];
 const selector=factory==='queue'?'.house-bot':'.forge-bot';
 test(`${factory} bubble mouse and keyboard`,async()=>withPage({width:390},async p=>{
  await show(p,{factory,state:{cards},onCard:()=>{}}); const card=p.locator(selector).first(), next=p.locator(selector).nth(1), bubble=p.locator('.about'); await card.waitFor(); if(factory==='forge') await waitForge(p);
  assert.equal(await card.getAttribute('title'),null); await card.hover(); await bubble.waitFor(); assert.match(await bubble.innerText(),/Example/); assert.equal(await bubble.locator('a').getAttribute('href'),'https://example.com/');
  const geometry=await bubble.evaluate(e=>{const a=e.getBoundingClientRect(),b=e.closest('.hsf').getBoundingClientRect(),l=e.querySelector('a').getBoundingClientRect();return [a.left>=b.left,a.right<=b.right,l.height]});assert.ok(geometry[0]&&geometry[1]&&geometry[2]>=44,JSON.stringify(geometry));
  await bubble.hover(); await p.waitForTimeout(250); assert.equal(await bubble.count(),1);await p.mouse.move(1,1);await bubble.waitFor({state:'detached'});
  await p.keyboard.press('Tab'); if (!await card.evaluate(e=>e===document.activeElement)) await card.focus(); await bubble.waitFor(); await p.keyboard.press('Tab');assert.ok(await bubble.locator('a').evaluate(e=>e===document.activeElement));await p.keyboard.press('Tab');assert.ok(await next.evaluate(e=>e===document.activeElement));await p.keyboard.press('Shift+Tab');assert.ok(await card.evaluate(e=>e===document.activeElement));
  await p.evaluate(()=>{window.escapes=0;document.addEventListener('keydown',e=>{if(e.key==='Escape')window.escapes++})});await p.keyboard.press('Escape');await bubble.waitFor({state:'detached'});assert.equal(await p.evaluate(()=>window.escapes),0);await p.keyboard.press('Escape');assert.equal(await p.evaluate(()=>window.escapes),1);
  await card.hover();await bubble.waitFor();await show(p,{factory,state:{cards:cards.map(c=>c.id==='a'?{...c,room:'mine'}:c)},onCard:()=>{}});await bubble.waitFor({state:'detached'});
 }));
 test(`${factory} bubble privacy and invalid links`,async()=>withPage({},async p=>{
  for(const [about,link,private_] of [[{private:true},false,true],[{name:'Unsafe',url:'javascript:alert(1)'},false,false],[undefined,false,false]]){
   await show(p,{factory,state:{cards:[{id:'a',room:'work',title:'A',about}]},onCard:()=>{}});const card=p.locator(selector).first();await card.waitFor();if(factory==='forge')await waitForge(p);await card.hover();
   if(about){await p.locator('.about').waitFor();assert.equal(await p.locator('.about a').count(),link?1:0);if(private_){assert.match(await p.locator('.about').innerText(),/Private/);assert.equal(await p.locator('.about svg').count(),1);}}else{await p.waitForTimeout(250);assert.equal(await p.locator('.about').count(),0);} await p.mouse.move(1,1);await p.waitForTimeout(250);
  }
 }));
 test(`${factory} bubble touch opens first and activates second`,async()=>withPage({width:390,touch:true},async p=>{
  await show(p,{factory,state:{cards},onCard:()=>{}});const card=p.locator(selector).first();await card.waitFor();if(factory==='forge')await waitForge(p);await card.tap();await p.locator('.about').waitFor();assert.equal((await p.evaluate(()=>window.calls)).length,0);await card.tap();assert.equal((await p.evaluate(()=>window.calls)).length,1);
  await show(p,{factory,state:{cards}});await card.tap();await p.locator('.about').waitFor();await card.tap();await p.locator('.about').waitFor({state:'detached'});await card.tap();await p.locator('.about').waitFor();await p.locator('body').tap({position:{x:1,y:1}});await p.locator('.about').waitFor({state:'detached'});
 }));
}
for(const factory of ['queue','forge']) for(const compat of [false,true]) test(`${factory} ${compat?'preact':'react'} in shadow root updates with bubble`,async()=>withPage({compat,shadow:true},async p=>{
 const cards=[{id:'a',room:'work',title:'A',about:{name:'Example',url:'https://example.com/'}}];await show(p,{factory,state:{cards},onCard:()=>{}});const card=p.locator(factory==='queue'?'.house-bot':'.forge-bot').first();await card.waitFor();if(factory==='forge')await waitForge(p);await card.hover();await p.locator('.about').waitFor();assert.ok(await p.locator('#root').evaluate(e=>!!e.shadowRoot.querySelector('style')));await show(p,{factory,state:{cards:[...cards,{id:'b',room:'work',title:'B'}]},onCard:()=>{}});await p.waitForFunction(()=>document.querySelector('#root').shadowRoot.querySelectorAll('.house-bot.is-work,.forge-bot.is-work').length===2);
}));

for(const factory of ['queue','forge']) test(`${factory} takes no new card with zero slots: every desk closes behind its card`,async()=>withPage({},async p=>{
 const s=fixture();s.slots=0;s.closedSlots=16;await show(p,{factory,state:s,onCard:()=>{}});await waitScene(p);if(factory==='forge')await waitForge(p);
 const work=p.locator(factory==='queue'?'.house-bot.is-work':'.forge-bot.is-work');assert.equal(await work.count(),7);assert.ok((await work.evaluateAll(all=>all.map(e=>e.getAttribute('aria-label')))).every(x=>x.endsWith('closes after this card')));
 assert.equal((await p.locator(factory==='queue'?'.label-office':'.forge-total-work').innerText()).trim(),'At work · 7');assert.equal(await p.locator(factory==='queue'?'.plan-desk.off':'.forge-off').count(),9);
}));
test('forge gives each project its own colour, and no logo covers a head or a « ! »',async()=>{for(const width of [1280,390]) await withPage({width},async p=>{
 const s=fixture();for(const x of Object.values(s.projects)) delete x.colour;await show(p,{factory:'forge',state:s,onCard:()=>{}});await waitForge(p);
 assert.equal(new Set(await p.locator('.forge-logo').evaluateAll(all=>all.map(e=>getComputedStyle(e).borderColor))).size,4);
 const mine=await p.locator('.forge-bot.is-mine').evaluateAll(all=>all.map(e=>parseFloat(e.style.left)*6.4));
 const logos=await p.locator('.forge-logo').evaluateAll(all=>{const stage=document.querySelector('.forge-stage').getBoundingClientRect(),x=v=>(v-stage.left)*640/stage.width,y=v=>(v-stage.top)*400/stage.height;return all.map(e=>{const r=e.getBoundingClientRect();return {left:x(r.left),right:x(r.right),top:y(r.top),bottom:y(r.bottom)}})});
 assert.ok(logos.every(b=>b.bottom<=278||b.top>=298||mine.every(x=>b.right<=x-8||b.left>=x+8)),JSON.stringify(logos));
});});
test('a bubble stays when its android walks away from a still mouse',async()=>withPage({},async p=>{
 // Every cast is among these cards: one of them is the courier, who paces.
 const cards=Array.from({length:16},(_,i)=>({id:'c'+i,room:'work',title:'C'+i,about:{name:'Example '+i,url:'https://example.com/'+i}}));
 await show(p,{factory:'forge',state:{cards},onCard:()=>{}});await waitForge(p);const from=await feet(p);await p.waitForTimeout(700);const to=await feet(p);
 const id=Object.keys(from).find(k=>Math.abs(from[k][0]-to[k][0])>3);assert.ok(id,'a courier paces');
 const box=await p.locator(`.forge-bot[data-key="${id}"]`).boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.locator('.about').waitFor();
 await p.waitForTimeout(3000);assert.equal(await p.locator('.about').innerText().then(x=>x.includes('Example '+id.slice(1))),true);
 await p.mouse.move(2,2);await p.locator('.about').waitFor({state:'detached'});
}));
for(const factory of ['queue','forge']) test(`${factory}: straight from one bubble's card to another, the new bubble stays`,async()=>withPage({},async p=>{
 await show(p,{factory,state:{cards:[{id:'a',room:'work',title:'A',about:{name:'Example'}},{id:'b',room:'mine',title:'B',about:{private:true}}]},onCard:()=>{}});await waitScene(p);if(factory==='forge')await waitForge(p);
 await p.locator('[aria-label^="A "]').hover();await p.locator('.about',{hasText:'Example'}).waitFor();await p.locator('[aria-label^="B "]').hover();await p.waitForTimeout(500);
 assert.equal(await p.locator('.about').innerText(),'Private');
}));
