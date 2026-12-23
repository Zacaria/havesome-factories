// The Forge scene: the canvas, with its counts, logos and card buttons in HTML.
import { h, Fragment, itemLabel, moreProps, useEffect, useRef, useState, workLabel } from './kit.js';
import { ProjectLogo } from './logo.js';
import { houseKey } from './queue-layout.js';
import { closingCards, Queue } from './queue.js';
import { FORGE_CAST, FORGE_SEATS, forgeColour, forgeLayout, forgeProject } from './forge-layout.js';
import { forgeStage } from './forge-stage.js';
import courier from './art/courier.webp';
import drafter from './art/drafter.webp';
import grinder from './art/grinder.webp';
import hologram from './art/hologram.webp';
import painter from './art/painter.webp';
import smith from './art/smith.webp';
import welder from './art/welder.webp';

// The sprites (960 × 240, frames of 80 px; rows walk, work, rest, the courier's second row runs), decoded once.
const ART = {courier,drafter,grinder,hologram,painter,smith,welder};
let forgeArt = null;
const loadForgeArt = () => forgeArt || (forgeArt = Promise.all(FORGE_CAST.map(name => new Promise((done,fail) => {
  const image = new Image(); image.onload = () => done(image); image.onerror = () => fail(new Error('The « ' + name + ' » sprites could not load')); image.src = ART[name];
}))).catch(error => { forgeArt = null; throw error; }));
// The ring of a card without a project.
const NO_PROJECT = '#8a83ad';
// The swatch of each kind, the colour of its place in the drawing.
const FORGE_KEY = {work:'#8fd92a',ready:'#c2455a',mine:'#ffd45a',blocked:'#6c5aa8'};
const forgeSwatch = colour => h('i',{className:'forge-swatch',style:{background:colour},'aria-hidden':true});
export function Forge(props) {
  const {house,desks,t,card,big,onMore,onError} = props;
  const stage = useRef(null), canvas = useRef(null), engine = useRef(null), [picked,setPicked] = useState(null), [failed,setFailed] = useState(false), [narrow,setNarrow] = useState(() => window.innerWidth < 600);
  const layout = forgeLayout(house,!big && narrow);
  const projects = new Map();
  ['work','ready','mine','blocked'].forEach(kind => house[kind].forEach(item => {
    const key = forgeProject(item); if (!key) return;
    if (!projects.has(key)) projects.set(key,{key,name:item.project,colour:item.colour,work:0,ready:0,mine:0,blocked:0});
    projects.get(key)[kind]++;
  }));
  const colours = new Map(forgeColour(Array.from(projects.keys()))), pick = projects.has(picked) ? picked : null;
  projects.forEach(p => { if (p.colour) colours.set(p.key,p.colour); }); colours.set('',NO_PROJECT);
  useEffect(() => {
    if (failed) return;
    let alive = true; const scene = forgeStage(canvas.current,stage.current); engine.current = scene;
    loadForgeArt().then(images => { if (alive) scene.art(images); }, error => { if (alive) { setFailed(true); if (onError) onError(error); } });
    return () => { alive = false; engine.current = null; scene.stop(); };
  },[failed]);
  useEffect(() => {
    if (failed || !stage.current) return;
    const observer = new ResizeObserver(entries => setNarrow(entries[0].contentRect.width < 560));
    observer.observe(stage.current); return () => observer.disconnect();
  },[failed]);
  useEffect(() => { if (engine.current) engine.current.update(house,layout,pick,colours); });
  // Without its sprites the forge shows nobody: the house says the same things.
  if (failed) return h(Fragment,null,h('p',{className:'house-note',role:'alert'},t('failed'),' ',h('button',{type:'button',className:'house-retry',onClick:() => setFailed(false)},t('retry'))),h(Queue,props));
  const seatOf = item => (layout.placed.get(houseKey(item)) || {}).seat, closing = closingCards(house.work,seatOf,desks.open), taken = new Set(house.work.map(seatOf));
  const shut = FORGE_SEATS.map((at,i) => Object.assign({i},at)).filter(({i}) => desks.open != null && i >= desks.open && i < desks.drawn && !taken.has(i));
  const place = (item,kind) => card(item,kind,closing.has(houseKey(item)));
  const total = kind => kind === 'work' ? workLabel(t,house.work.length,desks) : t(kind,{count:house[kind].length});
  const counts = p => ['work','ready','mine'].map(kind => [kind,t(kind,{count:p[kind]})]);
  const hidden = big ? layout.chips : [], seenProjects = new Set(), selected = projects.get(pick);
  const projectLabel = p => [p.name,...counts(p).map(c => c[1])].filter(Boolean).join(', ');
  const clear = () => { const first = Array.from(stage.current.querySelectorAll('.forge-logo')).find(el => el.tabIndex === 0 && el.getAttribute('aria-pressed') === 'true'); setPicked(null); if (first) first.focus(); };
  return h('div',{className:'forge' + (big ? ' big' : '')},
    h('ul',{className:'forge-legend'},...['work','ready','mine','blocked','scheduled'].map(kind => h('li',{key:kind,className:'forge-total-' + kind},FORGE_KEY[kind] && forgeSwatch(FORGE_KEY[kind]),total(kind),
      kind === 'scheduled' && house.more > 0 && h('b',{title:t('later',{count:house.more})},' +' + house.more)))),
    h('div',{className:'forge-view'},h('div',{className:'forge-stage' + (!big && narrow ? ' narrow' : ''),ref:stage},
      h('canvas',{ref:canvas,width:640,height:400,'aria-hidden':true}),
      selected && h('div',{className:'forge-status',role:'status'},h('span',{className:'forge-status-text'},projectLabel(selected)),h('button',{type:'button',className:'forge-picked',title:t('allProjects'),'aria-label':t('allProjects'),onClick:clear},
        h('b',null,selected.name),...counts(selected).map(([kind,label]) => h('span',{key:kind,title:label},forgeSwatch(FORGE_KEY[kind]),selected[kind])),h('svg',{className:'ico',viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:'M18 6 6 18M6 6l12 12'})))),
      ...shut.map(({i,x,y}) => h('i',{key:'off' + i,className:'forge-off','aria-hidden':true,style:{left:(x / 6.4) + '%',top:(y / 4) + '%'}})),
      ...Array.from(layout.placed.values(),({key,item,kind}) => { const [tag,attrs] = place(item,kind); return h(tag,{key,...attrs,className:'forge-bot is-' + kind + (closing.has(key) ? ' closes' : ''),'data-key':key}); }),
      h('div',{className:'forge-logos',role:'group','aria-label':t('projects')},...Array.from(layout.placed.values()).filter(({item}) => forgeProject(item)).map(({key,item}) => {
        const project = forgeProject(item), p = projects.get(project), first = !seenProjects.has(project); seenProjects.add(project);
        return h('button',{key,type:'button',className:'forge-logo' + (pick != null && pick !== project ? ' off' : ''),'data-key':key,style:{borderColor:colours.get(project)},tabIndex:first ? 0 : -1,'aria-pressed':pick === project,title:projectLabel(p),'aria-label':projectLabel(p),onClick:() => setPicked(pick === project ? null : project)},h(ProjectLogo,{item,size:'100%'}));
      })),
      ...layout.chips.map(chip => { const count = chip.items.length, at = {left:(chip.x / 6.4) + '%',top:(chip.y / 4) + '%'};
        // Enlarged, the cards past the last place are listed under the drawing.
        return h(!big && onMore ? 'button' : 'span',{key:'m' + chip.kind,...(!big && moreProps(t,count,onMore)),className:'forge-more more-' + chip.kind,style:at},'+' + count); }))),
    houseRest(hidden,total,t,place));
}
// Enlarged, the cards listed by state under the drawing.
function houseRest(chips, total, t, place) {
  return chips.length > 0 && h('div',{className:'house-rest'},...chips.map(chip => h('section',{key:chip.kind},
    h('h3',null,total(chip.kind)),h('ul',null,...chip.items.map(item => { const [tag,attrs] = place(item,chip.kind); return h('li',{key:houseKey(item)},h(tag,attrs,
      item.project_slug && h(ProjectLogo,{item,size:26}),h('span',null,item.title || item.project || itemLabel(t,item,chip.kind)))); })))));
}
