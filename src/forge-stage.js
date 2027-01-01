// The engine shared by the Forge and the kitchens: one character per card, on one canvas. Who moves where, the doors and
// the signs over the heads; the theme's cast draws the rest. No React here.
import { houseKey, houseMoves } from './queue-layout.js';
import { forgeHash, forgeProject, forgeWalk } from './forge-layout.js';
import { heroOf } from './forge-art.js';
import { forgeDecor, forgeDoor } from './forge-decor.js';

const NO_PROJECT = '#a39cc4',
  INK = '#0b0918';

export function forgeStage(canvas, root, theme) {
  const g = canvas.getContext('2d', { alpha: false }),
    actors = new Map(),
    opened = new Map();
  let art = null,
    layout = null,
    decor = null,
    decorKey = '',
    shut = [],
    picked = null,
    colours = new Map(),
    previous = null,
    nodes = [],
    frame = 0,
    last = 0,
    seen = true;
  // One layout pixel is two canvas pixels; everything drawn by hand sits on whole layout pixels.
  const R = (x, y, w, h, fill) => {
    g.fillStyle = fill;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const ring = (x, y, rx, ry, fill, size = 1, from = 0, to = 1) => {
    const n = Math.ceil((rx + ry) * 3.2);
    for (let i = Math.floor(n * from); i < n * to; i++) {
      const a = (i / n) * Math.PI * 2;
      R(x + Math.cos(a) * rx - size / 2, y + Math.sin(a) * ry - size / 2, size, size, fill);
    }
  };

  const colourOf = (a) => (a.project ? colours.get(a.project) || NO_PROJECT : NO_PROJECT);
  const works = (a) =>
    a.kind === 'work' && !a.path.length && !a.vanish && !a.item.stale && a.item.activity !== 'idle';
  const alphaOf = (a) =>
    (picked != null && a.project !== picked ? 0.16 : 1) *
    (a.kind === 'scheduled' && !a.path.length ? 0.5 : 1) *
    (1 - a.gone);

  // Over the head in the kitchens, where the sides are taken; beside it in the Forge.
  const over = !!theme.tables;
  const sign = (a, fill, ink) => {
    const top = over && a.kind === 'mine',
      x = Math.round(top ? a.x - 6 : a.x + 13 * a.scale),
      y = Math.round(a.y - (top ? 54 : 50) * a.scale) - 8;
    R(x - 1, y - 1, 14, 16, INK);
    R(x, y, 12, 14, fill);
    return (dx, dy, w, h) => R(x + dx, y + dy, w, h, ink);
  };

  // What a card that is not working says: it waits on the owner, it is blocked, it sleeps, it gives no news.
  function state(a, t, y) {
    if (a.kind === 'mine' || (a.kind === 'work' && a.item.stale)) {
      const jump = a.kind === 'mine' ? Math.max(0, Math.sin(t * 3 + a.phase * 9)) * 3 : 0;
      g.save();
      g.translate(0, -Math.round(jump));
      const ink = sign(a, '#ffc53d', INK);
      if (a.kind === 'mine') {
        ink(5, 2, 2, 6);
        ink(5, 10, 2, 2);
      } else {
        ink(3, 2, 6, 2);
        ink(7, 4, 2, 3);
        ink(5, 7, 2, 2);
        ink(5, 10, 2, 2);
      }
      g.restore();
    } else if (a.kind === 'blocked') {
      if (!over) {
        const w = 17 * a.scale;
        for (let i = 0; i < 4; i++) {
          const x = a.x - w + (i * w * 2) / 3;
          R(
            x,
            a.y - 44 * a.scale,
            1.5,
            46 * a.scale,
            ((t * 1.5 + i) | 0) % 4 ? '#ff3b4e' : '#ff8a96',
          );
        }
        R(a.x - w - 2, a.y - 45 * a.scale, w * 2 + 5, 2, '#8d1f35');
        R(a.x - w - 2, a.y + 2, w * 2 + 5, 2, '#8d1f35');
      }
      const x = Math.round(over ? a.x : a.x + 15 * a.scale),
        sy = Math.round(a.y - (over ? 62 : 47) * a.scale);
      for (let j = -7; j <= 7; j++) {
        const w = Math.round(Math.sqrt(52 - j * j));
        if (w) R(x - w, sy + j, w * 2, 1, '#ff3b4e');
      }
      R(x - 4, sy - 1, 8, 3, '#fff');
    } else if (a.kind === 'scheduled')
      for (let i = 0; i < 2; i++) {
        const u = (t * 0.28 + a.phase * 3 + i * 0.5) % 1,
          x = Math.round(a.x + 11 + u * 6),
          zy = Math.round(y - 38 * a.scale - u * 12);
        g.globalAlpha = Math.sin(u * Math.PI) * 0.95;
        for (const [dx, dy, w] of [
          [0, 0, 5],
          [3, 1, 1],
          [2, 2, 1],
          [1, 3, 1],
          [0, 4, 5],
        ])
          R(x + dx, zy + dy, w, 1, '#c9ccff');
      }
  }
  const cast = theme.cast({
    g,
    R,
    ring,
    INK,
    colourOf,
    works,
    alphaOf,
    state,
    scene: () => ({ art, layout }),
  });
  function draw(t) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(decor, 0, 0);
    g.scale(2, 2);
    g.imageSmoothingEnabled = false;
    cast.back(t);
    // A door opens when somebody comes near it.
    layout.doors
      .filter((d) => d.kind)
      .forEach((d) => {
        const near = Array.from(actors.values()).some(
            (a) => a.path.length && [d.pa, d.pb].some((p) => Math.hypot(p.x - a.x, p.y - a.y) < 30),
          ),
          key = d.a + d.b,
          open = Math.max(0, Math.min(1, (opened.get(key) || 0) + (near ? 0.2 : -0.1)));
        opened.set(key, open);
        forgeDoor(R, theme.decor, d, open);
      });
    // Whoever walks behind a table is hidden by it.
    [...actors.values(), ...cast.stations(shut, Array.from(actors.values()))]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .forEach((a) => void (a.draw ? a.draw() : cast.actor(a, t)));
  }

  const length = (from, path) =>
    path.reduce(
      (sum, p, i) =>
        sum + Math.hypot(p.x - (i ? path[i - 1] : from).x, p.y - (i ? path[i - 1] : from).y),
      0,
    );
  function send(a, path, run) {
    a.path = path;
    a.run = !!run;
    a.speed = Math.max(run ? 150 : 90, length(a, path) / 5);
  }
  // A new reading. The first one puts everybody in place, as does a new size; afterwards nobody jumps.
  function update(house, next, closed, pick, palette) {
    const resized = !layout || layout.width !== next.width || layout.height !== next.height,
      moves = new Map((previous ? houseMoves(previous, house) : []).map((m) => [m.key, m]));
    const still = !previous || resized;
    previous = house;
    layout = next;
    shut = closed;
    picked = pick;
    colours = palette;
    if (resized) {
      canvas.width = next.width * 2;
      canvas.height = next.height * 2;
    }
    const key = [
      next.width,
      next.height,
      next.seats.length,
      next.vertical,
      house.mine.length > 0,
    ].join(' ');
    if (key !== decorKey) {
      decorKey = key;
      decor = null;
    }
    layout.placed.forEach((to, key) => {
      let a = actors.get(key);
      if (!a) {
        a = {
          key,
          phase: (forgeHash(key) % 997) / 997,
          ...layout.doors[0].pa,
          room: 'outside',
          gone: 0,
          path: [],
          home: null,
        };
        actors.set(key, a);
      }
      const seated = !!layout.lanes[a.kind] && !a.path.length,
        moved = !a.home || a.home.x !== to.x || a.home.y !== to.y || a.vanish;
      Object.assign(a, {
        item: to.item,
        kind: to.kind,
        dir: to.dir,
        scale: to.scale,
        under: to.under,
        hero: heroOf(to.item),
        project: forgeProject(to.item),
        home: { x: to.x, y: to.y },
        vanish: false,
      });
      if (still)
        Object.assign(a, { x: to.x, y: to.y, path: [], run: false, room: a.kind, gone: 0 });
      else if (moved)
        send(
          a,
          forgeWalk(
            layout,
            { x: a.x, y: a.y, seated },
            a.room,
            { ...a.home, seated: !!layout.lanes[a.kind] },
            a.kind,
          ),
        );
    });
    actors.forEach((a, key) => {
      if (layout.placed.has(key) || a.vanish) return;
      if (still) {
        actors.delete(key);
        return;
      }
      const from = { x: a.x, y: a.y, seated: !!layout.lanes[a.kind] && !a.path.length };
      a.vanish = true;
      const to = moves.get(key)?.to,
        chip = layout.chips.find((c) => c.items.some((item) => houseKey(item) === key));
      // Still here, only past the last place: to the « +N ». Otherwise out, by the entrance if it never started.
      const [end, room] = chip
        ? [{ x: chip.x, y: chip.y + 18 }, chip.kind]
        : to === 'away'
          ? [layout.doors[0].pa, 'outside']
          : [layout.out, 'exit'];
      send(a, forgeWalk(layout, from, a.room, end, room), to === 'delivered');
    });
    nodes = Array.from(root.querySelectorAll('.forge-bot, .forge-logo'));
    follow();
  }
  function step(dt) {
    actors.forEach((a, key) => {
      let left = a.speed * dt;
      while (a.path.length && left > 0) {
        const p = a.path[0],
          d = Math.hypot(p.x - a.x, p.y - a.y);
        if (Math.abs(p.x - a.x) > 0.5) a.left = p.x < a.x;
        if (d <= left) {
          a.x = p.x;
          a.y = p.y;
          left -= d;
          a.path.shift();
          if (p.room) a.room = p.room;
        } else {
          a.x += ((p.x - a.x) * left) / d;
          a.y += ((p.y - a.y) * left) / d;
          left = 0;
        }
      }
      // The lift's doors close behind the one who leaves.
      a.gone = Math.max(
        0,
        Math.min(1, a.gone + (a.vanish && a.room === 'exit' && !a.path.length ? dt : -dt) * 5),
      );
      if (!a.path.length && a.vanish && (a.room !== 'exit' || a.gone === 1)) actors.delete(key);
    });
  }
  // Buttons and project plates follow their hero's feet.
  function follow() {
    let leaving = 0,
      walking = 0;
    actors.forEach((a) => {
      if (a.vanish) leaving++;
      else if (a.path.length) walking++;
    });
    nodes.forEach((el) => {
      const a = actors.get(el.dataset.key);
      if (!a) return;
      const plate = el.classList.contains('forge-logo'),
        x =
          !plate || a.under
            ? a.x
            : over
              ? Math.max(
                  a.path.length ? 0 : layout.rooms[a.kind].x + 11,
                  a.x - a.dir * (layout.vertical ? 19 : 15),
                )
              : a.x - a.dir * 15,
        left = `${(x * layout.z).toFixed(1)}px`,
        top = `${((a.y + (plate ? (a.under ? 7 : 5) : 3)) * layout.z).toFixed(1)}px`;
      if (el.style.left !== left) el.style.left = left;
      if (el.style.top !== top) el.style.top = top;
      // A name on the move would pass over the others.
      if (plate && el.hasAttribute('data-walks') !== a.path.length > 0)
        el.toggleAttribute('data-walks');
    });
    if (root.dataset.leaving !== String(leaving)) root.dataset.leaving = leaving;
    if (root.dataset.walking !== String(walking)) root.dataset.walking = walking;
  }
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = now - last;
    if (dt < 33 || !layout) return;
    last = now;
    step(Math.min(dt, 100) / 1000);
    follow();
    if (!art) return;
    decor ||= forgeDecor(layout, art, theme.decor, previous.mine.length > 0);
    draw(now / 1000);
  };
  // The loop runs only while the drawing is on screen and the page visible.
  const run = () => {
    const on = seen && !document.hidden;
    if (on && !frame) {
      last = performance.now() - 34;
      frame = requestAnimationFrame(tick);
    }
    if (!on && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const watch = new IntersectionObserver((list) => {
    seen = list[list.length - 1].isIntersecting;
    run();
  });
  watch.observe(canvas);
  document.addEventListener('visibilitychange', run);
  run();
  return {
    update,
    art: (images) => {
      art = images;
    },
    stop: () => {
      cancelAnimationFrame(frame);
      frame = 0;
      seen = false;
      watch.disconnect();
      document.removeEventListener('visibilitychange', run);
    },
  };
}
