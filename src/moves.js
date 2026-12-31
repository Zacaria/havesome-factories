// How characters move in the scenes built from HTML: the Queue and the Workshop.
import { h, useEffect, useRef, useState } from './kit.js';
import { HOUSE_KINDS, houseKey, houseMoves } from './queue-layout.js';

const HOUSE_MS = 2600;
// The width of the scene and, enlarged, the height the window leaves it.
export function useSize(root, big) {
  const [width, setWidth] = useState(0),
    [tall, setTall] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fit = () => {
      setWidth(el.clientWidth);
      if (big) setTall(Math.max(0, window.innerHeight - 130));
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return { width, tall };
}
// Everybody walks from their old place to the new one. Returns the cards that left and are still on their way out.
export function useMoves({ root, house, placed, layout, width }) {
  const last = useRef(null),
    [leaving, setLeaving] = useState([]);
  useEffect(() => {
    const before = last.current;
    last.current = { house, placed, layout, width };
    // First drawing, resize or hidden page: everyone is simply in place.
    if (
      !before ||
      !before.width ||
      before.width !== width ||
      before.layout.height !== layout.height ||
      document.hidden ||
      !root.current ||
      !root.current.animate
    )
      return;
    const bot = (key) =>
      Array.from(root.current.querySelectorAll('.house-bot')).find((el) => el.dataset.key === key);
    const moves = houseMoves(before.house, house),
      moved = new Set(moves.map((m) => m.key)),
      gone = [];
    const travel = (el, way, end, ms) => {
      const steps = way.filter(
          (p, i) => !i || Math.abs(p.x - way[i - 1].x) + Math.abs(p.y - way[i - 1].y) > 1,
        ),
        lengths = steps.map((p, i) =>
          i ? Math.hypot(p.x - steps[i - 1].x, p.y - steps[i - 1].y) : 0,
        ),
        sum = lengths.reduce((a, c) => a + c, 0) || 1;
      let run = 0;
      el.classList.add('moving');
      const motion = el.animate(
        steps.map((p, i) => {
          run += lengths[i];
          return {
            offset: Math.min(1, run / sum),
            transform: `translate(-50%,-50%) translate(${p.x - end.x}px,${p.y - end.y}px)`,
          };
        }),
        { duration: ms, easing: 'linear' },
      );
      motion.onfinish = motion.oncancel = () => el.classList.remove('moving');
    };
    const flip = (list) => list.slice().reverse();
    moves.forEach((move) => {
      const from = before.placed.get(move.key),
        to = placed.get(move.key);
      if (to) {
        const el = bot(move.key);
        if (!el) return;
        const start = from ? layout.toHall(from.at) : layout.outside.before;
        travel(el, start.concat(flip(layout.toHall(to.at))), to.at, HOUSE_MS);
      } else if (from && !HOUSE_KINDS.includes(move.to))
        gone.push(Object.assign({}, from, { key: move.key, to: move.to }));
    });
    // Someone slid along the queue or the bench.
    placed.forEach((to, key) => {
      const from = before.placed.get(key);
      if (
        moved.has(key) ||
        !from ||
        from.kind !== to.kind ||
        Math.hypot(from.at.x - to.at.x, from.at.y - to.at.y) < 1
      )
        return;
      const el = bot(key);
      if (el) travel(el, [from.at, to.at], to.at, 700);
    });
    if (gone.length) {
      setLeaving((old) => old.filter((x) => !gone.some((g) => g.key === x.key)).concat(gone));
    }
  });
  const drop = (key) => setLeaving((old) => old.filter((x) => x.key !== key));
  return [leaving, drop];
}
// A card that left: delivered with its parcel through the exit, or simply gone. Removed once outside.
export function HouseLeaver({ gone, layout, exitAt, art, done }) {
  const ref = useRef(null),
    delivered = gone.to === 'delivered';
  useEffect(() => {
    const way = layout
      .toHall(gone.at)
      .concat(gone.to === 'away' ? layout.outside.before : layout.outside.after);
    const lengths = way.map((p, i) => (i ? Math.hypot(p.x - way[i - 1].x, p.y - way[i - 1].y) : 0)),
      sum = lengths.reduce((a, c) => a + c, 0) || 1;
    let run = 0;
    ref.current.animate(
      way.map((p, i) => {
        run += lengths[i];
        return {
          offset: Math.min(1, run / sum),
          transform: `translate(-50%,-50%) translate(${p.x}px,${p.y}px)`,
        };
      }),
      { duration: HOUSE_MS + 600, easing: 'linear', fill: 'forwards' },
    );
    const timer = setTimeout(done, HOUSE_MS + 1900);
    return () => clearTimeout(timer);
  }, []);
  return h(
    'span',
    { 'aria-hidden': true },
    h(
      'span',
      {
        ref,
        className: 'house-bot house-leaver moving' + (delivered ? ' delivered' : ''),
        style: {
          left: 0,
          top: 0,
          width: gone.size,
          height: gone.tall || gone.size,
          transform: `translate(-50%,-50%) translate(${gone.at.x}px,${gone.at.y}px)`,
        },
      },
      h('span', { className: 'bot-art' }, art),
      h('i', { className: 'bot-parcel' }),
    ),
    delivered &&
      h(
        'span',
        { className: 'house-confetti', style: { left: exitAt.x, top: exitAt.y } },
        ...Array.from({ length: 14 }, (_, i) =>
          h('i', {
            key: i,
            style: {
              '--x': Math.round(Math.cos(i * 2.4) * (12 + i * 1.6)) + 'px',
              '--y': Math.round(Math.sin(i * 2.4) * (12 + i * 1.6)) + 'px',
              background: ['var(--amber)', 'var(--green)', 'var(--blue)', 'var(--purple)'][i % 4],
            },
          }),
        ),
      ),
  );
}
