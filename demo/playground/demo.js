import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { HavesomeFactories } from '../havesome-factories.js';
import { projects } from '../projects.js';

const h = React.createElement;
const Factory = HavesomeFactories.withReact(React);

const source = {
  kind: 'github',
  url: 'https://github.com/Zacaria/havesome-factories',
  label: 'Source code',
};
const about = {
  shop: {
    name: 'Corner Shop',
    links: [
      { kind: 'site', url: 'https://example.com/corner-shop', label: 'Visit the shop' },
      source,
    ],
  },
  bus: { name: 'Night Bus', links: [{ kind: 'site', url: 'https://example.com/night-bus' }] },
  garden: { name: 'Paper Garden', links: [source] },
  light: { private: true },
};
const cards = {
  a: { id: 'a', title: 'Write the welcome note', project: 'shop', activity: 'write' },
  b: { id: 'b', title: 'Check the evening route', project: 'bus', activity: 'browse' },
  c: { id: 'c', title: 'Choose the paper stock', project: 'garden', activity: 'think' },
  d: { id: 'd', title: 'Review the signal plan', project: 'light', activity: 'read' },
  e: { id: 'e', title: 'Prepare the tide chart', project: 'tide', activity: 'run' },
  f: { id: 'f', title: 'Organise the shelves', project: 'shop', activity: 'delegate' },
  g: { id: 'g', title: 'Confirm the launch date', project: 'bus', activity: 'think' },
  h: { id: 'h', title: 'Sketch a garden map', project: 'garden', activity: 'write' },
  i: { id: 'i', title: 'Gather reference photos', project: 'light', activity: 'browse' },
  j: { id: 'j', title: 'Set the next review', project: 'tide', activity: 'idle' },
  k: { id: 'k', title: 'Draft the opening hours', project: 'shop', activity: 'write' },
  l: { id: 'l', title: 'Plan a new stop', project: 'bus', activity: 'think' },
  m: { id: 'm', title: 'Collect opening photos', project: 'light', activity: 'read' },
  n: { id: 'n', title: 'Check the next tide', project: 'tide', activity: 'run' },
};
const models = ['haiku', 'sonnet', 'opus', 'gpt', 'other'],
  turns = [8, 63, 112, 27, 5, 34, 71, 3, 128, 15, 2, 41, 9, 88];
// How hard each one thinks; two cards have no measure.
const thinking = [1, 2, 3, undefined, 3, 2, 1, 2, 3, 1, undefined, 2, 1, 3];
Object.values(cards).forEach(
  (card, i) =>
    void Object.assign(card, {
      model: models[(i + ((i / 5) | 0)) % 5],
      turns: turns[i],
      thinking: thinking[i],
    }),
);
// A big team: sixteen cards at work, one delivered and replaced at each step.
const ring = Array.from({ length: 24 }, (_, i) => ({
  ...Object.values(cards)[i % 14],
  id: 'team' + i,
  model: models[i % 5],
  turns: turns[(i * 3 + 2) % 14] + i,
  project: Object.keys(projects)[(i * 2 + ((i / 5) | 0)) % 5],
}));
const aside = [
  ['mine', 1],
  ['mine', 8],
  ['blocked', 5],
  ['blocked', 12],
].map(([room, i]) => ({ ...ring[i], id: 'aside' + i, room }));
const crowdAt = (step) => [
  ...ring.map((_, i) => ({
    ...ring[(step + i) % 24],
    room: i < 16 ? 'work' : i < 19 ? 'ready' : 'scheduled',
  })),
  ...aside,
];
// A stable cast moves through the rooms, then returns to the first shift.
const scenes = [
  {
    caption: 'A new shift begins',
    work: 'abcdef',
    ready: 'hi',
    mine: 'g',
    blocked: 'j',
    scheduled: 'k',
  },
  {
    caption: 'A card arrives',
    work: 'abcdef',
    ready: 'hilmn',
    mine: 'g',
    blocked: 'j',
    scheduled: 'k',
  },
  {
    caption: 'The next card starts',
    work: 'abcdeh',
    ready: 'il',
    mine: 'g',
    blocked: 'j',
    scheduled: 'k',
    done: 'f',
  },
  {
    caption: 'Waiting for an answer',
    work: 'abdeh',
    ready: 'il',
    mine: 'cg',
    blocked: 'j',
    scheduled: 'k',
  },
  {
    caption: 'The owner answers',
    work: 'abcdeh',
    ready: 'il',
    mine: 'g',
    blocked: 'j',
    scheduled: 'k',
  },
  {
    caption: 'A delivery leaves',
    work: 'bcdehi',
    ready: 'l',
    mine: 'g',
    blocked: 'j',
    scheduled: 'k',
    done: 'a',
  },
  {
    caption: 'A new card is scheduled',
    work: 'bcdehi',
    ready: 'l',
    mine: 'g',
    blocked: 'j',
    scheduled: 'ak',
  },
  {
    caption: 'Ready for another shift',
    work: 'abcdef',
    ready: 'hi',
    mine: 'g',
    blocked: 'j',
    scheduled: 'k',
    done: 'i',
  },
];
function makeState(step, { min, crowd }) {
  const scene = scenes[step % scenes.length];
  const list = crowd
    ? crowdAt(step)
    : ['work', 'ready', 'mine', 'blocked', 'scheduled'].flatMap((room) =>
        [...(scene[room] || '')].map((id) => ({ ...cards[id], room })),
      );
  const done = crowd ? [ring[(step + 23) % 24].id] : [...(scene.done || '')];
  return min
    ? { cards: list.map(({ id, room }) => ({ id, room })), done }
    : {
        cards: list.map((card) => ({
          ...card,
          ...(about[card.project] ? { about: about[card.project] } : {}),
        })),
        done,
        projects,
        delivered: 12 + step,
        ...(crowd ? { slots: 16 } : { slots: 8, closedSlots: 2, later: 3 }),
      };
}
const fields = {
  project: 'Project',
  activity: 'Activity',
  about: 'Links',
  model: 'Model',
  turns: 'Turns',
  thinking: 'Thinking',
  delivered: 'Delivered count',
};
function readLocation() {
  const params = new URLSearchParams(location.search);
  return {
    factory: HavesomeFactories.factories.some((f) => f.id === params.get('factory'))
      ? params.get('factory')
      : HavesomeFactories.factories[0].id,
    min: params.get('fields') === 'min',
    crowd: params.get('team') === 'big',
    hide: (params.get('hide') || '').split(',').filter((name) => Object.hasOwn(fields, name)),
  };
}
function App() {
  const [settings, setSettings] = useState(readLocation);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [big, setBig] = useState(false);
  const [last, setLast] = useState('No card pressed yet.');
  const step = () => setIndex((i) => i + 1);
  useEffect(() => {
    const onPop = () => setSettings(readLocation());
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Keep the timer stable; step uses the state updater.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(step, 4000);
    return () => clearInterval(timer);
  }, [playing]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Expose the state updater once without replacing the demo API on each render.
  useEffect(() => {
    window.demo = { step, pause: () => setPlaying(false) };
    return () => {
      delete window.demo;
    };
  }, []);
  function update(key, value) {
    const url = new URL(location.href);
    if (value === 'all' || value === 'small' || value === '') url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    if (url.href === location.href) return;
    history.pushState(null, '', url);
    setSettings(readLocation());
  }
  const selected = HavesomeFactories.factories.find((f) => f.id === settings.factory);
  return h(
    'div',
    { className: 'shell' },
    h(
      'header',
      null,
      h(
        'div',
        null,
        h('p', { className: 'eyebrow' }, 'An animated state viewer'),
        h('h1', null, 'Havesome Factories'),
        h('p', { className: 'intro' }, 'A little window into a team at work.'),
      ),
      h('span', { className: 'version' }, 'v' + HavesomeFactories.version),
    ),
    h(
      'div',
      { className: 'workspace' },
      h(
        'aside',
        { 'aria-label': 'Demo settings' },
        h(
          'div',
          { className: 'field' },
          h('label', { className: 'section-title', htmlFor: 'factory' }, 'Factory'),
          h(
            'select',
            {
              id: 'factory',
              value: settings.factory,
              onChange: (e) => update('factory', e.target.value),
            },
            HavesomeFactories.factories.map((f) => h('option', { key: f.id, value: f.id }, f.name)),
          ),
          h('p', { className: 'hint' }, 'Same work, a different view.'),
        ),
        h(
          'div',
          { className: 'field' },
          h('p', { className: 'section-title' }, 'Team'),
          h(
            'div',
            { className: 'segmented', role: 'group', 'aria-label': 'Team' },
            h(
              'button',
              {
                className: 'control',
                type: 'button',
                'aria-pressed': !settings.crowd,
                onClick: () => update('team', 'small'),
              },
              '6 at work',
            ),
            h(
              'button',
              {
                className: 'control',
                type: 'button',
                'aria-pressed': settings.crowd,
                onClick: () => update('team', 'big'),
              },
              '16 at work',
            ),
          ),
        ),
        h(
          'div',
          { className: 'field' },
          h('p', { className: 'section-title' }, 'Card data'),
          h(
            'div',
            { className: 'segmented', role: 'group', 'aria-label': 'Card data' },
            h(
              'button',
              {
                className: 'control',
                type: 'button',
                'aria-pressed': !settings.min,
                onClick: () => update('fields', 'all'),
              },
              'All fields',
            ),
            h(
              'button',
              {
                className: 'control',
                type: 'button',
                'aria-pressed': settings.min,
                onClick: () => update('fields', 'min'),
              },
              'Only id and room',
            ),
          ),
          h('p', { className: 'hint' }, 'Try the smallest possible card.'),
        ),
        !settings.min &&
          h(
            'div',
            { className: 'field' },
            h('p', { className: 'section-title' }, 'What the scene shows'),
            h(
              'div',
              { className: 'checks' },
              Object.entries(fields).map(([name, label]) =>
                h(
                  'label',
                  { key: name },
                  h('input', {
                    type: 'checkbox',
                    disabled: !selected.capabilities.includes(name),
                    checked: selected.capabilities.includes(name) && !settings.hide.includes(name),
                    onChange: (e) =>
                      update(
                        'hide',
                        (e.target.checked
                          ? settings.hide.filter((x) => x !== name)
                          : [...settings.hide, name]
                        ).join(','),
                      ),
                  }),
                  label,
                ),
              ),
            ),
          ),
      ),
      h(
        'main',
        null,
        h(
          'div',
          { className: 'scene-head' },
          h('h2', null, selected.name, ' factory'),
          h(
            'span',
            { className: 'live' },
            h('span', { className: 'dot', 'aria-hidden': true }),
            settings.crowd ? 'A full house' : scenes[index % scenes.length].caption,
          ),
        ),
        h(
          'section',
          { className: 'scene', 'aria-label': selected.name + ' factory scene' },
          h(Factory, {
            factory: settings.factory,
            state: makeState(index, settings),
            capabilities: Object.fromEntries(settings.hide.map((name) => [name, false])),
            big,
            onMore: () => setBig(true),
            ...(settings.min
              ? {}
              : {
                  onCard: (card) => setLast('Last pressed: ' + card.title + ' (' + card.id + ').'),
                }),
          }),
        ),
        h(
          'div',
          { className: 'scene-controls' },
          h(
            'button',
            {
              className: 'control',
              type: 'button',
              'aria-pressed': big,
              onClick: () => setBig((v) => !v),
            },
            'Enlarge',
          ),
          h('button', { className: 'control', type: 'button', onClick: step }, 'Next step'),
          h(
            'button',
            { className: 'control primary', type: 'button', onClick: () => setPlaying((v) => !v) },
            playing ? 'Pause' : 'Play',
          ),
        ),
        h(
          'p',
          { className: 'last', 'aria-live': 'polite' },
          settings.min ? 'Card presses are off in minimal mode.' : last,
        ),
        h(
          'div',
          { className: 'footer' },
          h('p', null, 'A fictional team, running on a repeating timeline.'),
          h('p', null, 'Select a character to see its card; some have a little more to tell.'),
        ),
      ),
    ),
  );
}

createRoot(document.getElementById('root')).render(h(App));
