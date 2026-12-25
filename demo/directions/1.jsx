// Direction 1, the night tower: one scene per floor. A floor lights up when somebody waits on you, and your lift goes there.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animate } from 'motion';
import { Factory, answer, ask, bayer, ditherCanvas, hash, noise, projects, rgb, scenes, stateOf, team, wait } from './shared.jsx';

const FLOORS = ['forge','bistrot','trattoria','workshop','queue'], ORDER = [0,2,1,3,0,4];
let lit = null;

function Tower() {
  const [teams,setTeams] = useState(() => FLOORS.map((_,i) => team({from:1 + i * 17,mine:i === 1 ? 1 : 0}))), [calls,setCalls] = useState(1);
  const floors = useRef([]), cabin = useRef(null), at = useRef(0), pressed = useRef(() => {});
  const change = (f, how) => setTeams(all => all.with(f,how(all[f])));
  const ride = async f => {
    const y = floors.current[f].offsetTop + floors.current[f].offsetHeight - cabin.current.offsetHeight - 8, far = Math.abs(at.current - f); at.current = f;
    await animate(cabin.current,{y},{duration:.9 + far * .55,ease:[.45,0,.2,1]});
  };
  useEffect(() => {
    let on = true;
    (async () => {
      await ride(0);
      for (let n = 0, f = 1; on; f = ORDER[n++ % 6]) {
        if (n) { change(f,ask); setCalls(f); }
        await Promise.race([wait(n ? 5200 : 2400),new Promise(ok => { pressed.current = to => { if (to === f) ok(); else ride(to); }; })]);
        pressed.current = () => {};
        await ride(f); await wait(700); change(f,answer); setCalls(null); await wait(3400);
      }
    })();
    return () => { on = false; };
  },[]);
  useEffect(() => { lit = calls == null ? null : floors.current[calls]; },[calls]);
  return <>
    <div className="roof" aria-hidden="true"><svg viewBox="0 0 700 84" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges">
      <path fill="#22324a" d="M40 40h64v34H40zM48 32h48v8H48zM46 74h6v10h-6zM92 74h6v10h-6zM330 54h120v30H330zM600 0h4v84h-4zM586 16h32v3h-32zM590 30h24v3h-24zM520 62h40v22h-40zM0 78h700v6H0z"/><path fill="#31455f" d="M40 46h64v3H40zM40 58h64v3H40zM338 62h30v4h-30zM338 70h30v4h-30zM380 62h30v4h-30zM380 70h30v4h-30z"/><path fill="#ff6f61" d="M599 0h6v6h-6z"/></svg></div>
    <div className="shaft"><div className="cabin" ref={cabin}><i/>You</div></div>
    <div className="floors">{FLOORS.map((id,i) => <section key={id} className={'floor' + (calls === i ? ' calls' : '')} ref={el => { floors.current[i] = el; }}>
      <button className="plate" type="button" onClick={() => pressed.current(i)}><b>{5 - i}</b>{scenes.find(s => s.id === id).name}<span>{calls === i && 'Waiting on you'}</span></button>
      <div className="scene"><Factory factory={id} state={stateOf(teams[i],projects)} onCard={() => pressed.current(i)}/></div>
    </section>)}</div>
    <div className="street"/>
  </>;
}
createRoot(document.getElementById('tower')).render(<Tower/>);

// The sign: each letter's bulbs change shape in turn.
let i = 0; document.querySelectorAll('h1 span').forEach(line => { line.innerHTML = [...line.textContent].map(c => c === ' ' ? '&nbsp;' : `<i class="led" style="--i:${i++};font-style:normal">${c}</i>`).join(''); });

const SKY = ['#050b1a','#08142b','#0d2342','#15395a','#28586f','#8a6a4a','#e39a3c','#ffc862'].map(rgb), CITY = [rgb('#0b1930'),rgb('#060e1e')], WINDOW = rgb('#ffcf73'), GLOW = rgb('#ffb52e'), STAR = rgb('#cfe2ff');
let glow = 0, box = null;
const paint = (x, y, t, w, h, tops) => {
  const b = bayer(x,y);
  if (glow > .01 && box) { const dx = Math.max(box.l - x,0,x - box.r), dy = Math.max(box.t - y,0,y - box.b), d = Math.hypot(dx,dy * 1.5); if (glow * .5 * Math.exp(-d / 15) > b) return GLOW; }
  for (let k = 1; k >= 0; k--) if (y > tops[k][x]) {
    const wx = x % 4, wy = y % 5, cx = x >> 2, cy = y / 5 | 0;
    return wx > 0 && wx < 3 && wy > 1 && wy < 4 && y > tops[k][x] + 2 && noise(cx * 7.3 + k * 50,cy * 5.1 + t * .05) > .68 ? WINDOW : CITY[k];
  }
  const v = y / h, dawn = .5 - .5 * Math.cos(t / 9), level = Math.pow(v,1.7) * (4.7 + dawn * 1.1) + Math.max(0,v - .8) * 11 + (noise(x / 46 + t * .05,y / 9) - .5) * 2 * v;
  if (v < .55 && hash(x,y) > .9975 && hash(x + 3,y) * .6 + .4 * Math.sin(t + x) > .1) return STAR;
  return SKY[Math.max(0,Math.min(7,Math.floor(level + b)))];
};
paint.frame = (t, w, h) => {
  glow += ((lit ? 1 : 0) - glow) * .12;
  if (lit) { const r = lit.getBoundingClientRect(); box = {l:r.left / 4,r:r.right / 4,t:r.top / 4,b:r.bottom / 4}; }
  return [0,1].map(k => { const tops = []; for (let x = 0; x < w; x++) { const c = Math.floor((x + k * 9) / (k ? 23 : 15)); tops.push(h * (k ? 1.01 : .95) - hash(c,k + 4) * h * .13); } return tops; });
};
ditherCanvas(document.getElementById('sky'),4,paint);
