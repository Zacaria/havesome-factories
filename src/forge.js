// The scene shared by the Forge and the kitchens: each card is a character, drawn by its `theme`. The canvas, with its labels,
// plates and card buttons in HTML.
import { h, Fragment, moreProps, useEffect, useRef, useState, workLabel } from './kit.js';
import { ProjectLogo } from './logo.js';
import { houseKey } from './queue-layout.js';
import { closingCards, Queue } from './queue.js';
import { forgeColour, forgeLayout, forgeProject } from './forge-layout.js';
import { heroOf, levelOf, loadArt } from './forge-art.js';
import { forgeStage } from './forge-stage.js';

const KINDS = ['work', 'ready', 'mine', 'blocked', 'scheduled'];
export function Forge(props) {
  const { theme, house, desks, t, card, big, onMore, onError } = props,
    { tables, decor } = theme,
    swatch = (kind) =>
      h('i', {
        className: 'forge-swatch',
        style: { background: decor.zones[kind] },
        'aria-hidden': true,
      });
  const root = useRef(null),
    stage = useRef(null),
    canvas = useRef(null),
    engine = useRef(null),
    [size, setSize] = useState(null),
    [picked, setPicked] = useState(null),
    [failed, setFailed] = useState(false);
  const layout = forgeLayout(house, desks, {
      width: size?.width || 800,
      big,
      tall: size?.tall,
      tables,
    }),
    { z, rooms } = layout,
    placed = Array.from(layout.placed.values());
  const projects = new Map();
  KINDS.forEach(
    (kind) =>
      void house[kind].forEach((item) => {
        const key = forgeProject(item);
        if (!key) return;
        if (!projects.has(key))
          projects.set(key, {
            key,
            name: item.project,
            colour: item.colour,
            work: 0,
            ready: 0,
            mine: 0,
            blocked: 0,
            scheduled: 0,
          });
        projects.get(key)[kind]++;
      }),
  );
  const colours = new Map(forgeColour(Array.from(projects.keys()))),
    pick = projects.has(picked) ? picked : null;
  projects.forEach((p) => {
    if (p.colour) colours.set(p.key, p.colour);
  });
  const seatOf = (item) => (layout.placed.get(houseKey(item)) || {}).seat,
    closing = closingCards(house.work, seatOf, desks.open),
    taken = new Set(house.work.map(seatOf));
  const shut = layout.seats.filter(
    (_, i) => desks.open != null && i >= desks.open && !taken.has(i),
  );
  useEffect(() => {
    if (failed) return;
    const el = root.current,
      fit = () =>
        setSize((old) => {
          const width = el.clientWidth,
            tall = Math.max(0, window.innerHeight - 130);
          return old && old.width === width && (!big || old.tall === tall) ? old : { width, tall };
        });
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [failed, big]);
  useEffect(() => {
    if (failed) return;
    let alive = true;
    const scene = forgeStage(canvas.current, stage.current, theme);
    engine.current = scene;
    loadArt(theme).then(
      (images) => {
        if (alive) scene.art(images);
      },
      (error) => {
        if (alive) {
          setFailed(true);
          if (onError) onError(error);
        }
      },
    );
    return () => {
      alive = false;
      engine.current = null;
      scene.stop();
    };
  }, [failed]);
  useEffect(() => {
    if (engine.current && size) engine.current.update(house, layout, shut, pick, colours);
  });
  // Without its images the scene shows nobody: the queue says the same things.
  if (failed)
    return h(
      Fragment,
      null,
      h(
        'p',
        { className: 'house-note', role: 'alert' },
        t('failed'),
        ' ',
        h(
          'button',
          { type: 'button', className: 'house-retry', onClick: () => setFailed(false) },
          t('retry'),
        ),
      ),
      h(Queue, props),
    );

  const total = (kind) =>
    kind === 'work'
      ? workLabel(t, house.work.length, desks)
      : t(kind, { count: house[kind].length });
  const counts = (p) =>
      ['work', 'ready', 'mine'].map((kind) => [kind, t(kind, { count: p[kind] })]),
    projectLabel = (p) => [p.name, ...counts(p).map((c) => c[1])].filter(Boolean).join(', ');
  const at = (x, y) => ({ left: x * z, top: y * z }),
    seen = new Set(),
    selected = projects.get(pick),
    down = layout.vertical;
  const clear = () => {
    const first = Array.from(stage.current.querySelectorAll('.forge-logo')).find(
      (el) => el.tabIndex === 0 && el.getAttribute('aria-pressed') === 'true',
    );
    setPicked(null);
    if (first) first.focus();
  };
  return h(
    'div',
    {
      ref: root,
      className:
        'forge' +
        (tables ? ' kitchen' : '') +
        (big ? ' big' : '') +
        (z > 1 ? ' twice' : '') +
        (layout.vertical ? ' slim' : ''),
    },
    h(
      'div',
      {
        ref: stage,
        className: 'forge-stage',
        style: { width: layout.width * z, height: layout.height * z, background: decor.ground },
      },
      h('canvas', { ref: canvas, 'aria-hidden': true }),
      ...KINDS.map((kind) =>
        h(
          'span',
          {
            key: kind,
            className:
              'forge-label label-' + kind + (kind === 'mine' && house.mine.length ? ' calls' : ''),
            style: {
              ...at(
                rooms[kind].x + (layout.vertical ? 3 : 5),
                rooms[kind].y +
                  (tables && layout.vertical && kind === 'work'
                    ? 1
                    : kind === 'work' || rooms[kind].y
                      ? 5
                      : 4),
              ),
              maxWidth: rooms[kind].w * z - (layout.vertical ? 5 : 10),
            },
          },
          swatch(kind),
          h('span', null, total(kind)),
          kind === 'scheduled' &&
            house.more > 0 &&
            h('b', { title: t('later', { count: house.more }) }, '+' + house.more),
        ),
      ),
      h(
        'span',
        {
          key: 'exit',
          className: 'forge-label label-exit',
          style: down ? at(5, rooms.exit.y + 9) : at(rooms.exit.x + 4, 4),
        },
        t('exit'),
        h('b', { 'aria-hidden': true }, down ? '↓' : '→'),
      ),
      ...shut.map(({ x, y }, i) =>
        h('i', { key: 'off' + i, className: 'forge-off', 'aria-hidden': true, style: at(x, y) }),
      ),
      ...placed.map(({ key, item, kind, w, h: tall }) => {
        const [tag, attrs] = card(item, kind, closing.has(key));
        return h(tag, {
          key,
          ...attrs,
          className: 'forge-bot is-' + kind + (closing.has(key) ? ' closes' : ''),
          'data-key': key,
          'data-hero': heroOf(item),
          'data-level': levelOf(item),
          style: { width: w * z, height: tall * z },
        });
      }),
      h(
        'div',
        { key: 'logos', className: 'forge-logos', role: 'group', 'aria-label': t('projects') },
        ...placed
          .filter(({ item }) => forgeProject(item))
          .map(({ key, item, name, under }) => {
            const project = forgeProject(item),
              p = projects.get(project),
              first = !seen.has(project),
              label = projectLabel(p);
            seen.add(project);
            return h(
              'button',
              {
                key,
                type: 'button',
                className:
                  'forge-logo' +
                  (under ? '' : ' beside') +
                  (pick != null && pick !== project ? ' off' : ''),
                'data-key': key,
                style: {
                  borderColor: colours.get(project),
                  maxWidth: name && p.name ? name : undefined,
                },
                tabIndex: first ? 0 : -1,
                'aria-pressed': pick === project,
                title: label,
                'aria-label': label,
                onClick: () => setPicked(pick === project ? null : project),
              },
              (item.logo || !(name && p.name)) && h(ProjectLogo, { item }),
              name > 0 && p.name && h('span', { className: 'forge-name' }, p.name),
            );
          }),
      ),
      ...layout.chips.map((chip) =>
        h(
          onMore ? 'button' : 'span',
          {
            key: 'more' + chip.kind,
            ...moreProps(t, chip.items.length, onMore),
            className: 'forge-more more-' + chip.kind,
            style: at(chip.x, chip.y),
          },
          '+' + chip.items.length,
        ),
      ),
      selected &&
        h(
          'div',
          {
            key: 'status',
            className: 'forge-status' + (down ? ' down' : ''),
            role: 'status',
            style: down ? undefined : { right: (layout.width - rooms.mine.x) * z + 2 },
          },
          h('span', { className: 'forge-status-text' }, projectLabel(selected)),
          h(
            'button',
            {
              type: 'button',
              className: 'forge-picked',
              title: t('allProjects'),
              'aria-label': t('allProjects'),
              onClick: clear,
            },
            h('b', null, selected.name),
            ...counts(selected).map(([kind, label]) =>
              h('span', { key: kind, title: label }, swatch(kind), selected[kind]),
            ),
            h(
              'svg',
              {
                className: 'ico',
                viewBox: '0 0 24 24',
                fill: 'none',
                stroke: 'currentColor',
                strokeWidth: 1.6,
                strokeLinecap: 'round',
                strokeLinejoin: 'round',
                'aria-hidden': true,
              },
              h('path', { d: 'M18 6 6 18M6 6l12 12' }),
            ),
          ),
        ),
    ),
  );
}
