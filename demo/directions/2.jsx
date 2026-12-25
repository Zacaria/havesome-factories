// Direction 2, the pass: every card is an order ticket on the rail. You are the chef: answer the ticket and the cook goes back to work.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { AnimatePresence, motion } from 'motion/react';
import { Factory, answer, ask, bayer, ditherCanvas, noise, projects, rgb, stateOf, team, wait } from './shared.jsx';

const ROOMS = {ready:'Ready',work:'At work',mine:'Waiting on you'};
function tile(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const fill = paint(x,y); if (fill) { g.fillStyle = fill; g.fillRect(x,y,1,1); } } return `url(${c.toDataURL()})`; }
const bars = Object.fromEntries(Object.entries(projects).map(([key,{colour}]) => [key,tile(80,8,(x,y) => 1.15 - x / 72 > bayer(x,y) && colour)]));
let slices = 5;

function Ticket({card, room, extra, onAnswer}) {
  const [stamped,setStamped] = useState(false), mine = room === 'mine';
  const reply = async () => { if (stamped) return; setStamped(true); await wait(900); onAnswer(card.id); };
  // Nobody answered: the chef's second does, so the kitchen never stops.
  useEffect(() => { if (!mine) return void setStamped(false); const timer = setTimeout(reply,11000); return () => clearTimeout(timer); },[mine]);
  return <motion.li layout className={'is-' + room + (extra ? ' extra' : '')} initial={{y:-190}} animate={{y:0}} exit={{y:-230,transition:{duration:.6}}} transition={{type:'spring',stiffness:90,damping:15}}>
    <motion.div className="paper" animate={{rotate:mine ? [-2.6,2.2] : [-1.1,1.1]}} transition={{duration:2.2 + card.turns % 5 * .3,repeat:Infinity,repeatType:'mirror',ease:'easeInOut'}}>
      <div className="bar" style={{backgroundImage:bars[card.project]}}/>
      <b>{projects[card.project].name}</b><p>{card.title}</p><small>{ROOMS[room]}</small>
      {mine && <button className="reply" type="button" onClick={reply}>Answer</button>}
      {stamped && mine && <motion.span className="stamp" initial={{scale:2.1,opacity:0,rotate:-24}} animate={{scale:1,opacity:1,rotate:-11}} transition={{type:'spring',stiffness:260,damping:17}}>OK</motion.span>}
    </motion.div>
  </motion.li>;
}
function Pass() {
  const [kitchen,setKitchen] = useState(() => team({from:3,mine:1})), last = useRef(0);
  const onAnswer = id => { last.current = Date.now(); setKitchen(t => answer(t,id)); };
  useEffect(() => { slices = kitchen.delivered % 8 + 1; },[kitchen.delivered]);
  useEffect(() => { if (kitchen.mine.length) return; const timer = setTimeout(() => setKitchen(ask),4200); return () => clearTimeout(timer); },[kitchen.mine.length]);
  const tickets = ['ready','work','mine'].flatMap(room => kitchen[room].map((card,i) => ({card,room,extra:room === 'ready' || room === 'work' && i > (kitchen.mine.length ? 0 : 1)})));
  return <>
    <div className="rail"><ul className="tickets"><AnimatePresence mode="popLayout">{tickets.map(({card,room,extra}) => <Ticket key={card.id} {...{card,room,extra,onAnswer}}/>)}</AnimatePresence></ul></div>
    <div className="window"><Factory factory="trattoria" state={stateOf(kitchen,projects)} onCard={card => { if (card.room === 'mine') onAnswer(card.id); }}/></div>
  </>;
}
createRoot(document.getElementById('pass')).render(<Pass/>);

const STEAM = [rgb('#fbdcb4'),rgb('#f6c391')];
ditherCanvas(document.getElementById('steam'),4,(x, y, t, w, h) => {
  const v = y / h, d = noise(x / 34 + Math.sin(y / 22 + t * .2) * .5,y / 26 + t * .42) * .75 + noise(x / 13,y / 11 + t * .7) * .35 - .52 + (v - .5) * .42, b = bayer(x,y);
  return d * 2.1 > b ? STEAM[d > .3 && b < .3 ? 1 : 0] : null;
});
// A slice for every card delivered; the eighth one closes the box and a new pizza starts.
const CRUST = [rgb('#b9601f'),rgb('#8c3d12')], CHEESE = [rgb('#ffd25e'),rgb('#f7a733'),rgb('#e8792a')], SALAMI = [rgb('#d42a16'),rgb('#9c1a0e')], BASIL = rgb('#1f6b3a'), PLATE = rgb('#e9b98a');
let shown = 5;
const pizza = (x, y, t) => {
  const px = (x - 55) / 54, py = (y - 55) / 54, r = Math.hypot(px,py), b = bayer(x,y); if (r > 1) return null;
  const turn = t * .07, a = ((Math.atan2(py,px) - turn) / (Math.PI * 2) % 1 + 1) % 1 * 8, s = Math.floor(a), f = a - s;
  if (s + f * .999 > shown) return r > .94 || r < .9 && r > .87 ? PLATE : b > .9 ? PLATE : null;
  if (Math.min(f,1 - f) * r < .022) return null;
  const light = (px + py) * .35; if (r > .87) return CRUST[light + .5 > b ? 1 : 0];
  for (const [sr,sa,size] of [[.62,.28,.12],[.66,.76,.11],[.34,.5,.1]]) { const q = (s + sa) / 8 * Math.PI * 2 + turn, d = Math.hypot(px - Math.cos(q) * sr,py - Math.sin(q) * sr); if (d < size) return SALAMI[light + d / size * .55 > b ? 1 : 0]; }
  { const q = (s + .5) / 8 * Math.PI * 2 + turn, d = Math.hypot(px - Math.cos(q) * .78,(py - Math.sin(q) * .78) * 1.7); if (d < .06) return BASIL; }
  return CHEESE[Math.min(2,Math.max(0,Math.floor(light + noise(px * 5 + 9 + s,py * 5 + 9) * 1.5 + b)))];
};
pizza.frame = () => { shown += Math.max(-.7,Math.min(.06,slices - shown)); };
ditherCanvas(document.getElementById('pizza'),4,pizza,{fps:12,size:110});
document.getElementById('cloth').style.background = tile(32,32,(x,y) => { const a = x < 16, b = y < 16; return a && b ? '#d42a16' : (a || b) && bayer(x,y) < .5 ? '#d42a16' : '#fff8ea'; }) + ' 50% 0/96px 96px';
