// The entry: which factories exist, and the component that draws one.
import { h, itemLabel, labeller, setReact } from './kit.js';
import { useBubble } from './about.js';
import { stateToHouse } from './state.js';
import { Queue } from './queue.js';
import { Forge } from './forge.js';
import { FORGE } from './forge-theme.js';
import { TRATTORIA } from './trattoria.js';
import { BISTROT } from './bistrot.js';
import { Workshop } from './workshop.js';
import { css } from './style.js';

const SCENES = {queue:Queue, forge:Forge, trattoria:Forge, bistrot:Forge, workshop:Workshop}, THEMES = {forge:FORGE, trattoria:TRATTORIA, bistrot:BISTROT};
// `options`: the optional card fields a factory draws. It ignores the others.
const factories = [
  {id:'queue', name:'Queue', options:['title','project','activity','about']},
  {id:'forge', name:'Forge', options:['title','project','activity','about','model','aura','thinking']},
  {id:'trattoria', name:'Trattoria', options:['title','project','activity','about','model','aura','turns','thinking']},
  {id:'bistrot', name:'Bistrot', options:['title','project','activity','about','model','aura','turns','thinking']},
  {id:'workshop', name:'Workshop', options:['title','project','activity','about','model','aura','turns','thinking']}
];

function Factory({factory, state, labels, options, big = false, onCard, onMore, onError}) {
  const {id,options:drawn} = factories.find(one => one.id === factory) || factories[0], {house,desks} = stateToHouse(state,drawn.includes('thinking') ? options : {...options,thinking:false}), t = labeller(labels), {root,card,bubble} = useBubble({house,t,onCard});
  return h('div',{ref:root,className:'hsf'},
    h(SCENES[id],{key:id,theme:THEMES[id],house,desks,t,big,delivered:state?.delivered,onMore,onError,card:(item,kind,closes) => card(item,kind,itemLabel(t,item,kind,closes))}),
    bubble);
}

const withReact = React => { setReact(React); return Factory; };

export default {version:__VERSION__, css, factories, withReact};
