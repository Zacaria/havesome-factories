// The bubble of a card: a project's name and links, or a padlock. It opens on hover, keyboard focus and touch.
import { h, useEffect, useRef, useState } from './kit.js';

const webUrl = (url) => {
  try {
    return /^https?:$/.test(new URL(url).protocol) ? url : null;
  } catch {
    return null;
  }
};
export function aboutOf({ about }) {
  if (!about) return null;
  if (about.private) return { private: true };
  const links = (about.links || [])
    .filter((one) => one && webUrl(one.url))
    .map(({ kind, url, label }) => ({
      kind,
      url,
      label: label || url.replace(/^https?:\/\//i, '').replace(/\/$/, ''),
    }));
  return about.name || links.length ? { name: about.name, links } : null;
}

export function useBubble({ house, t, onCard }) {
  const root = useRef(null),
    node = useRef(null),
    done = useRef(false),
    timer = useRef(0),
    pointer = useRef(''),
    [open, setOpen] = useState(null);
  const keep = () => {
      clearTimeout(timer.current);
      timer.current = 0;
    },
    hide = () => {
      keep();
      done.current = false;
      setOpen(null);
    };
  const show = (item, kind, el, hover = false) => {
    keep();
    const frame = root.current.getBoundingClientRect(),
      r = el.getBoundingClientRect();
    setOpen({
      id: item.id,
      kind,
      el,
      hover,
      rect: r,
      x: r.left + r.width / 2 - frame.left,
      top: r.top - frame.top,
      bottom: r.bottom - frame.top,
    });
  };
  const item = open && house[open.kind].find((one) => one.id === open.id),
    about = item && aboutOf(item);
  // The card changed room, left, or its element is gone.
  useEffect(() => {
    if (open && (!about || !open.el.isConnected)) hide();
  });
  useEffect(() => keep, []);
  useEffect(() => {
    if (!open) return;
    const press = (e) => {
      const path = e.composedPath();
      if (!path.includes(node.current) && !path.includes(open.el)) hide();
    };
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (node.current && node.current.contains(e.composedPath()[0])) open.el.focus();
      hide();
    };
    // Opened by the mouse, it closes 200 ms after the mouse left the card and the bubble. A character that walks away
    // from a still mouse does not close it: the place where it stood counts as the card.
    const move = (e) => {
      const path = e.composedPath(),
        { left, right, top, bottom } = open.rect;
      if (
        path.includes(node.current) ||
        path.includes(open.el) ||
        (e.clientX >= left && e.clientX <= right && e.clientY >= top && e.clientY <= bottom)
      )
        return keep();
      if (!timer.current) timer.current = setTimeout(hide, 200);
    };
    if (open.hover) document.addEventListener('pointermove', move, true);
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('keydown', key, true);
    return () => {
      keep();
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('keydown', key, true);
    };
  }, [open]);
  const inside = (el) => !!el && !!node.current && node.current.contains(el);

  // The element of a card: what a press does, and what opens the bubble.
  const card = (item, kind, label) => {
    const press = onCard && (() => onCard(item.original)),
      about = aboutOf(item);
    if (!about)
      return press
        ? ['button', { type: 'button', title: label, 'aria-label': label, onClick: press }]
        : [
            'span',
            item.title || item.project || item.status || item.thinking
              ? { role: 'img', title: label, 'aria-label': label }
              : { 'aria-hidden': true },
          ];
    const shown = () => open && open.id === item.id;
    return [
      'button',
      {
        type: 'button',
        'aria-label':
          label + ' · ' + (about.private ? t('private') : about.name || about.links[0].label),
        'aria-expanded': !!shown(),
        onPointerDown: (e) => {
          pointer.current = e.pointerType;
        },
        onPointerEnter: (e) => {
          if (e.pointerType === 'mouse' && !shown()) show(item, kind, e.currentTarget, true);
        },
        onFocus: (e) => {
          if (e.currentTarget.matches(':focus-visible')) show(item, kind, e.currentTarget);
        },
        onBlur: (e) => {
          done.current = false;
          if (!inside(e.relatedTarget)) hide();
        },
        onKeyDown: (e) => {
          pointer.current = '';
          const first = node.current && node.current.querySelector('a');
          if (e.key === 'Tab' && !e.shiftKey && shown() && first && !done.current) {
            e.preventDefault();
            first.focus();
          }
        },
        // By touch, the first press shows the bubble; the second one opens the card, or closes the bubble.
        onClick: (e) => {
          const touch = pointer.current === 'touch';
          if (touch ? shown() : press) {
            hide();
            return press && press();
          }
          show(item, kind, e.currentTarget);
        },
      },
    ];
  };

  // Above the card, or below when the scene has no room there; never past its sides.
  const place = (el) => {
    node.current = el;
    if (!el) return;
    el.style.left =
      Math.max(
        4,
        Math.min(root.current.clientWidth - el.offsetWidth - 4, open.x - el.offsetWidth / 2),
      ) + 'px';
    el.style.top =
      (open.top - el.offsetHeight - 6 >= 0 ? open.top - el.offsetHeight - 6 : open.bottom + 6) +
      'px';
  };
  const bubble =
    about &&
    h(
      'div',
      {
        ref: place,
        className: 'about',
        role: 'group',
        'aria-label': about.private ? t('private') : about.name || about.links[0].label,
      },
      about.private &&
        h(
          'span',
          { className: 'about-name' },
          h(
            'svg',
            {
              viewBox: '0 0 24 24',
              width: 16,
              height: 16,
              fill: 'none',
              stroke: 'currentColor',
              strokeWidth: 2,
              'aria-hidden': true,
            },
            h('rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }),
            h('path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }),
          ),
          t('private'),
        ),
      about.name && h('b', { className: 'about-name' }, about.name),
      !about.private &&
        about.links.map(({ kind, url, label }, i) =>
          h(
            'a',
            {
              key: i,
              href: url,
              target: '_blank',
              rel: 'noopener noreferrer',
              onKeyDown: (e) => {
                if (e.key !== 'Tab') return;
                const links = node.current.querySelectorAll('a');
                if (
                  (e.shiftKey && e.currentTarget === links[0]) ||
                  (!e.shiftKey && e.currentTarget === links[links.length - 1])
                ) {
                  e.preventDefault();
                  done.current = !e.shiftKey;
                  open.el.focus();
                }
              },
              onBlur: (e) => {
                if (e.relatedTarget !== open.el && !inside(e.relatedTarget)) hide();
              },
            },
            kind === 'github'
              ? h(
                  'svg',
                  {
                    viewBox: '0 0 16 16',
                    width: 16,
                    height: 16,
                    fill: 'currentColor',
                    'aria-hidden': true,
                  },
                  h('path', {
                    d: 'M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656',
                  }),
                )
              : h(
                  'svg',
                  {
                    viewBox: '0 0 24 24',
                    width: 16,
                    height: 16,
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: 2,
                    'aria-hidden': true,
                  },
                  h('circle', { cx: 12, cy: 12, r: 9 }),
                  h('path', { d: 'M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18' }),
                ),
            h('span', null, label),
          ),
        ),
    );
  return { root, card, bubble };
}
