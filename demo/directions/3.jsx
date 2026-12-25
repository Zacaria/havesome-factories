// Direction 3, the paper model: the real Queue stands up on a table like a pop-up book, wired to the state that draws it.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, animate, motion } from 'motion/react';
import { Factory, answer, ask, bayer, cardsOf, ditherCanvas, projects, rgb, stateOf, team } from './shared.jsx';

function tile(size, paint) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (paint(x,y)) { g.fillStyle = '#1b2596'; g.fillRect(x,y,1,1); } return `url(${c.toDataURL()})`; }
const DOTS = tile(4,(x,y) => bayer(x,y) < .3), SOFT = tile(4,(x,y) => bayer(x,y) < .42);

// The scene draws its walls flat, as « M x y H x V y » paths: each stroke becomes a paper wall.
function readWalls(board) {
  const walls = [];
  board.querySelectorAll('.plan-wall').forEach(path => { let x = 0, y = 0; for (const [,c,a] of path.getAttribute('d').matchAll(/([MHV])([\d. -]+)/g)) { const n = a.trim().split(/ +/).map(Number); if (c === 'M') [x,y] = n; else if (c === 'H') { walls.push({x:Math.min(x,n[0]),y,w:Math.abs(n[0] - x)}); x = n[0]; } else { walls.push({x,y:Math.min(y,n[0]),w:Math.abs(n[0] - y),side:true}); y = n[0]; } } });
  const house = board.querySelector('.house'); return {walls,w:house.clientWidth,h:house.clientHeight,bot:board.querySelector('.is-work')?.offsetWidth};
}
function Model() {
  const [crew,setCrew] = useState(() => team({from:2,work:5,ready:1,mine:1,scheduled:1,blocked:1})), [plan,setPlan] = useState({walls:[],w:0,h:0}), [stand,setStand] = useState(0);
  const board = useRef(null), stage = useRef(null), line = useRef(null), knot = useRef(null);
  useEffect(() => { const timer = setTimeout(() => setCrew(crew.mine.length ? t => answer(t) : ask),crew.mine.length ? 6500 : 4200); return () => clearTimeout(timer); },[crew]);
  useLayoutEffect(() => { const read = () => setPlan(readWalls(board.current)), house = board.current.querySelector('.house'), size = new ResizeObserver(read), drawn = new MutationObserver(read); size.observe(house); drawn.observe(house,{childList:true}); return () => { size.disconnect(); drawn.disconnect(); }; },[]);
  useEffect(() => { const pop = animate(0,1,{type:'spring',stiffness:38,damping:8,delay:.5,onUpdate:setStand}); return () => pop.stop(); },[]);
  useEffect(() => {
    let frame, px = 0, py = 0, x = 0, y = 0; const move = e => { if (e.pointerType === 'mouse') { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; } }; addEventListener('pointermove',move);
    const tick = now => {
      frame = requestAnimationFrame(tick); const narrow = innerWidth <= 900; x += (px - x) * .05; y += (py - y) * .05;
      board.current.style.transform = `scale(${narrow ? .9 : stage.current.clientWidth / 760}) rotateX(${(narrow ? 38 : 45) - y * 9}deg) rotateZ(${(narrow ? -3 : -9) + Math.sin(now / 5200) * (narrow ? 2.5 : 3.5) - x * 13}deg)`;
      const page = line.current.ownerSVGElement.getBoundingClientRect(), row = document.querySelector('.sheet .mine'), bot = board.current.querySelector('.house-bot.is-mine .bot-art'), show = row && bot;
      line.current.style.opacity = knot.current.style.opacity = show ? 1 : 0; if (!show) return;
      const a = row.getBoundingClientRect(), b = bot.getBoundingClientRect(), x2 = b.left + b.width / 2 - page.left, y2 = b.top + b.height * .3 - page.top;
      const [x1,y1] = narrow ? [a.right - 40 - page.left,a.top - page.top] : [a.right - page.left,a.top + a.height / 2 - page.top];
      line.current.setAttribute('d',narrow ? `M${x1} ${y1}C${x1} ${y1 - 110} ${x2} ${y2 + 170} ${x2} ${y2 + b.height * .6}` : `M${x1} ${y1}C${x1 + 190} ${y1 + 30} ${x2 - 210} ${y2 + 190} ${x2} ${y2 + b.height * .6}`);
      knot.current.setAttribute('x',x2 - 6); knot.current.setAttribute('y',y2 + b.height * .6 - 6);
    };
    frame = requestAnimationFrame(tick); return () => { cancelAnimationFrame(frame); removeEventListener('pointermove',move); };
  },[]);
  const wall = 90 * stand, cards = cardsOf(crew).filter(c => ['work','ready','mine'].includes(c.room)).sort((a,b) => parseInt(a.id.slice(1)) - parseInt(b.id.slice(1)));
  return <>
    <div className="stage" ref={stage} style={{'--tall':plan.h * .9 + 'px'}}><div className="board" ref={board} style={{'--stand':stand * 64,'--tall-bot':plan.bot * 1.3 + 'px'}}>
      <div className="drop" style={{background:SOFT + ' 0 0/16px 16px'}}/>
      <div className="edge" style={{left:0,top:plan.h,width:plan.w,transform:'rotateX(-90deg)'}}/><div className="edge" style={{left:0,top:0,width:plan.h,background:'#6f8bd0',transform:'rotateZ(90deg) rotateX(-90deg)'}}/><div className="edge" style={{left:plan.w,top:0,width:plan.h,transform:'rotateZ(90deg) rotateX(-90deg)'}}/>
      <Factory factory="queue" big state={stateOf(crew,projects)} onCard={card => { if (card.room === 'mine') setCrew(t => answer(t,card.id)); }}/>
      {plan.walls.map((w,i) => <div key={i} aria-hidden="true" className={'wall' + (w.side ? ' side' : '')} style={{left:w.x,top:w.y,width:w.w,marginTop:innerWidth <= 900 ? -14 : -18,transform:(w.side ? 'rotateZ(90deg) ' : '') + `rotateX(${-wall}deg)`}}/>)}
    </div></div>
    <div className="sheet"><p>cards: [</p><ul><AnimatePresence initial={false} mode="popLayout">{cards.map(c => <motion.li layout key={c.id} className={c.room} initial={{opacity:0,x:-30}} animate={{opacity:1,x:0}} exit={{opacity:0,x:60}}>{`{ id: '${c.id}', room: `}<motion.b key={c.room} initial={{y:-14,opacity:0}} animate={{y:0,opacity:1}}>{`'${c.room}'`}</motion.b>{' },'}</motion.li>)}</AnimatePresence></ul><p>]</p></div>
    <svg className="link" aria-hidden="true"><path ref={line} fill="none" stroke="#ff5a3c" strokeWidth="4" strokeDasharray="4 4"><animate attributeName="stroke-dashoffset" from="16" to="0" dur="1.2s" repeatCount="indefinite"/></path><rect ref={knot} width="12" height="12" fill="#ff5a3c"/></svg>
  </>;
}
createRoot(document.getElementById('model')).render(<Model/>);

const shade = document.querySelector('.shade'); shade.style.backgroundImage = DOTS; shade.style.backgroundSize = '12px 12px'; shade.style.imageRendering = 'pixelated';
document.querySelectorAll('h1 span').forEach((line,l) => { line.innerHTML = [...line.textContent].map(c => c === ' ' ? ' ' : `<i>${c}</i>`).join(''); line.querySelectorAll('i').forEach((el,i) => { animate(el,{rotateX:[88,0],y:[14,0]},{type:'spring',stiffness:90,damping:9,delay:l * .25 + i * .045}); animate(el,{rotate:[-1.2,1.2]},{duration:3 + i % 4 * .5,repeat:Infinity,repeatType:'mirror',ease:'easeInOut',delay:3 + i * .1}); }); });

// Daylight through a window, sliding slowly across the table.
const LIGHT = rgb('#e4f2ff'), DEEP = rgb('#a9cce9');
ditherCanvas(document.getElementById('light'),4,(x, y, t, w, h) => {
  const u = (x - w * .5 + y * .75) / (w * .2) + Math.sin(t / 16) * .9, v = y / h, b = bayer(x,y), pane = Math.abs(u) % 1, inside = Math.abs(u) < 2 && pane > .07 && pane < .93 && Math.abs(v * 3 % 1 - .5) < .46;
  if (inside) return (1 - Math.abs(u) / 2.6) * (1.05 - v * .55) > b ? LIGHT : null;
  return v * .5 + Math.abs(u) * .07 - .1 > b ? DEEP : null;
});
