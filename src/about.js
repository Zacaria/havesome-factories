// The bubble of a card: a project's name and link, or a padlock. It opens on hover, keyboard focus and touch.
import { h, useEffect, useRef, useState } from './kit.js';

const webUrl = url => { try { return /^https?:$/.test(new URL(url).protocol) ? url : null; } catch { return null; } };
export function aboutOf({about}) {
  if (!about) return null;
  if (about.private) return {private:true};
  const url = webUrl(about.url);
  return about.name || url ? {name:about.name,url,link:about.link} : null;
}

export function useBubble({house, t, onCard}) {
  const root = useRef(null), node = useRef(null), link = useRef(null), timer = useRef(0), pointer = useRef(''), [open,setOpen] = useState(null);
  const keep = () => { clearTimeout(timer.current); timer.current = 0; }, hide = () => { keep(); setOpen(null); };
  const show = (item, kind, el, hover = false) => {
    keep();
    const frame = root.current.getBoundingClientRect(), r = el.getBoundingClientRect();
    setOpen({id:item.id,kind,el,hover,rect:r,x:r.left + r.width / 2 - frame.left,top:r.top - frame.top,bottom:r.bottom - frame.top});
  };
  const item = open && house[open.kind].find(one => one.id === open.id), about = item && aboutOf(item);
  // The card changed room, left, or its element is gone.
  useEffect(() => { if (open && (!about || !open.el.isConnected)) hide(); });
  useEffect(() => keep,[]);
  useEffect(() => {
    if (!open) return;
    const press = e => { const path = e.composedPath(); if (!path.includes(node.current) && !path.includes(open.el)) hide(); };
    const key = e => { if (e.key !== 'Escape') return; e.stopPropagation(); if (node.current && node.current.contains(e.composedPath()[0])) open.el.focus(); hide(); };
    // Opened by the mouse, it closes 200 ms after the mouse left the card and the bubble. A character that walks away
    // from a still mouse does not close it: the place where it stood counts as the card.
    const move = e => {
      const path = e.composedPath(), {left,right,top,bottom} = open.rect;
      if (path.includes(node.current) || path.includes(open.el) || e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom) return keep();
      if (!timer.current) timer.current = setTimeout(hide,200);
    };
    if (open.hover) document.addEventListener('pointermove',move,true);
    document.addEventListener('pointerdown',press,true); document.addEventListener('keydown',key,true);
    return () => { keep(); document.removeEventListener('pointermove',move,true); document.removeEventListener('pointerdown',press,true); document.removeEventListener('keydown',key,true); };
  },[open]);
  const inside = el => !!el && !!node.current && node.current.contains(el);

  // The element of a card: what a press does, and what opens the bubble.
  const card = (item, kind, label) => {
    const press = onCard && (() => onCard(item.original)), about = aboutOf(item);
    if (!about) return press ? ['button',{type:'button',title:label,'aria-label':label,onClick:press}]
      : ['span',item.title || item.project ? {role:'img',title:label,'aria-label':label} : {'aria-hidden':true}];
    const shown = () => open && open.id === item.id;
    return ['button',{type:'button','aria-label':label + ' · ' + (about.private ? t('private') : about.name || about.url),'aria-expanded':!!shown(),
      onPointerDown:e => { pointer.current = e.pointerType; },
      onPointerEnter:e => { if (e.pointerType === 'mouse' && !shown()) show(item,kind,e.currentTarget,true); },
      onFocus:e => { if (e.currentTarget.matches(':focus-visible')) show(item,kind,e.currentTarget); },
      onBlur:e => { if (!inside(e.relatedTarget)) hide(); },
      onKeyDown:e => { pointer.current = ''; if (e.key === 'Tab' && !e.shiftKey && shown() && link.current) { e.preventDefault(); link.current.focus(); } },
      // By touch, the first press shows the bubble; the second one opens the card, or closes the bubble.
      onClick:e => {
        const touch = pointer.current === 'touch';
        if (touch ? shown() : press) { hide(); return press && press(); }
        show(item,kind,e.currentTarget);
      }}];
  };

  // Above the card, or below when the scene has no room there; never past its sides.
  const place = el => {
    node.current = el; if (!el) return;
    el.style.left = Math.max(4,Math.min(root.current.clientWidth - el.offsetWidth - 4,open.x - el.offsetWidth / 2)) + 'px';
    el.style.top = (open.top - el.offsetHeight - 6 >= 0 ? open.top - el.offsetHeight - 6 : open.bottom + 6) + 'px';
  };
  const bubble = about && h('div',{ref:place,className:'about',role:'group','aria-label':about.private ? t('private') : about.name || about.url},
    about.private && h('span',{className:'about-name'},h('svg',{viewBox:'0 0 24 24',width:16,height:16,fill:'none',stroke:'currentColor',strokeWidth:2,'aria-hidden':true},h('rect',{x:4,y:11,width:16,height:10,rx:2}),h('path',{d:'M8 11V7a4 4 0 0 1 8 0v4'})),t('private')),
    about.name && h('b',{className:'about-name'},about.name),
    about.url && h('a',{ref:link,href:about.url,target:'_blank',rel:'noopener noreferrer',
      onKeyDown:e => { if (e.key !== 'Tab') return; if (e.shiftKey) e.preventDefault(); open.el.focus(); },
      onBlur:e => { if (e.relatedTarget !== open.el) hide(); }},h('span',null,about.link || about.url.replace(/^https?:\/\//i,'').replace(/\/$/,''))));
  return {root, card, bubble};
}
