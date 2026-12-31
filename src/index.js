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

const SCENES = { queue: Queue, forge: Forge, trattoria: Forge, bistrot: Forge, workshop: Workshop },
  THEMES = { forge: FORGE, trattoria: TRATTORIA, bistrot: BISTROT };
// `capabilities`: what a factory can show. It drops the rest; the title is always there.
const factories = [
  { id: 'queue', name: 'Robot House', capabilities: ['project', 'activity', 'about'] },
  {
    id: 'forge',
    name: 'Neo-Tokyo Rooftop',
    capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking'],
  },
  {
    id: 'trattoria',
    name: 'Italian Kitchen',
    capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking'],
  },
  {
    id: 'bistrot',
    name: 'French Kitchen',
    capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking'],
  },
  {
    id: 'workshop',
    name: 'Robot Workshop',
    capabilities: ['project', 'activity', 'about', 'model', 'turns', 'thinking', 'delivered'],
  },
];

function Factory({ factory, state, labels, capabilities, big = false, onCard, onMore, onError }) {
  const { id, capabilities: drawn } = factories.find((one) => one.id === factory) || factories[0],
    shown = drawn.filter((name) => capabilities?.[name] !== false),
    { house, desks } = stateToHouse(state, shown),
    t = labeller(labels),
    { root, card, bubble } = useBubble({ house, t, onCard });
  return h(
    'div',
    { ref: root, className: 'hsf' },
    h('style', null, css),
    h(SCENES[id], {
      key: id,
      theme: THEMES[id],
      house,
      desks,
      t,
      big,
      delivered: shown.includes('delivered') ? state?.delivered : undefined,
      onMore,
      onError,
      card: (item, kind, closes) => card(item, kind, itemLabel(t, item, kind, closes)),
    }),
    bubble,
  );
}

const withReact = (React) => {
  setReact(React);
  return Factory;
};

export default { version: __VERSION__, css, factories, withReact };
