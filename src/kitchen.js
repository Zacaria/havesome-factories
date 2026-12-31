// The cooks of the kitchens: each one at its table, its dish growing with the turns of its card, its hat with its
// thinking, and what it does in a bubble. Pictures, dishes and sizes come from the theme.
import { heroSheet, levelOf } from './forge-art.js';

// How long a cook's gesture takes, in seconds.
const ROUND = 3.6;
// The frame of a cook along one gesture (0 to 1).
const GESTURE = (p) => (p < 0.5 ? 4 + (((p * 12) | 0) % 2) : p < 0.64 ? 6 : p < 0.84 ? 7 : 0);
// What a card is doing, as a 9 x 7 drawing in the bubble over its head.
const DOING = {
  write: [
    '......##.',
    '.....####',
    '....####.',
    '...####..',
    '..####...',
    '.###.....',
    '.#.......',
  ],
  run: ['#........', '##.......', '.##......', '..##.....', '.##......', '##.......', '#...#####'],
  read: ['.........', '####.####', '#...#...#', '#...#...#', '#...#...#', '####.####', '....#....'],
  browse: [
    '..###....',
    '.#...#...',
    '.#...#...',
    '.#...#...',
    '..####...',
    '.....##..',
    '......##.',
  ],
  delegate: [
    '.###.....',
    '.###...#.',
    '.###..###',
    '.......#.',
    '#####....',
    '#####....',
    '#####....',
  ],
  think: [
    '.........',
    '.........',
    '.........',
    '.#..#..#.',
    '.........',
    '.........',
    '.........',
  ],
};

// `heads`: for each cook, how wide a hat it takes (`k`) and where the hat's band sits in each pose, from the feet, facing
// right. `hats`: how high each level of thinking stands, for the bubble above. `dish(hero)`: its row in the dishes sheet, how
// tall it is at each level of turns, and whether it is served cold. `parcel` draws what a delivery carries.
export const kitchen =
  ({ heads, hats, dish, parcel, beside = false, low = 1 }) =>
  ({ g, R, INK, colourOf, works, alphaOf, state, scene }) => {
    // The table beside a cook, and its dish; without a `level`, the table alone.
    function table(x, y, dir, s, t, seed, level, hero) {
      const { props, dishes } = scene().art,
        w = 32 * s,
        h = 21 * s,
        top = Math.round(y - h + 2);
      g.drawImage(
        props,
        4 * 108 + 24,
        108 - 47,
        60,
        47,
        Math.round(x - w / 2),
        top - 2,
        Math.round(w),
        Math.round(h) + 1,
      );
      if (level == null) return;
      const { row, tall, cold } = dish(hero),
        at = Math.round(x + dir * 8 * s),
        base = top + 1;
      g.drawImage(
        dishes,
        level * 76,
        row * 64,
        76,
        64,
        Math.round(at - 19 * s),
        Math.round(base + 2 - 32 * s),
        Math.round(38 * s),
        Math.round(32 * s),
      );
      // Steam.
      if (!cold)
        for (let i = 0; i < 3; i++) {
          const u = (t * 0.3 + i / 3 + seed) % 1;
          g.save();
          g.globalAlpha *= Math.sin(u * Math.PI) * 0.5;
          R(
            at + (i - 1) * 4 + Math.sin(u * 7 + i) * 2,
            base - tall[level] * s - u * 9 * s,
            1.5,
            2,
            '#f6ead8',
          );
          g.restore();
        }
    }

    // What a cook is doing, over its head. Drawn twice as big where there is room.
    function bubble(a, x, hat) {
      const { layout } = scene(),
        rows = DOING[a.item.activity] || DOING.think,
        k = a.scale === 1 ? 2 : 1.5,
        w = Math.ceil(9 * k + 4),
        h = Math.ceil(7 * k + 4),
        { k: wide, at } = heads[a.hero];
      let left = Math.round(x - w / 2),
        top = Math.round(a.y + (at[0][1] - (hat ? hats[hat] * wide : 6)) * a.scale) - h - 4,
        side = 0;
      // Under the kitchen's title, and where rows are tight if the theme says so, it stands beside the hat, over the table.
      const { work } = layout.rooms,
        under = work.y + 23;
      const tight = beside && layout.vertical && !layout.big;
      if (tight || (top < under && left < work.x + 140)) {
        side = a.dir;
        left = Math.round(x + side * 23 * a.scale - w / 2);
        top = tight ? Math.round(a.y - 62 * a.scale) : under;
      }
      const mid = left + Math.round(w / 2);
      R(left - 1, top, w + 2, h, INK);
      R(left, top - 1, w, h + 2, INK);
      if (side) R(side > 0 ? left - 4 : left + w, top + h - 7, 4, 5, INK);
      else {
        R(mid - 3, top + h, 6, 3, INK);
        R(mid - 1, top + h + 3, 2, 1, INK);
      }
      R(left, top, w, h, '#fff4dc');
      if (side) R(side > 0 ? left - 3 : left + w - 1, top + h - 6, 4, 3, '#fff4dc');
      else R(mid - 2, top + h, 4, 2, '#fff4dc');
      rows.forEach(
        (row, j) =>
          void [...row].forEach((c, i) => {
            if (c === '#') {
              g.fillStyle = '#b3261e';
              g.fillRect(left + 2 + i * k, top + 2 + j * k, k, k);
            }
          }),
      );
    }

    function actor(a, t) {
      const { art, layout } = scene(),
        here = !a.path.length,
        cooks = works(a),
        p = cooks ? (t / ROUND + a.phase) % 1 : 0,
        { dir, scale: s } = a;
      const pose = !here ? 1 + (((t * (a.run ? 11 : 8)) | 0) % 3) : cooks ? GESTURE(p) : 0,
        flip = here ? dir < 0 : a.left,
        off = a.kind === 'blocked' && here,
        hat = a.kind === 'work' ? a.item.thinking || 0 : 0;
      // At its table a cook stands a little behind the middle of its place.
      const seated = here && !a.vanish && !!layout.lanes[a.kind],
        x = Math.round(a.x - (seated ? dir * 9 * s : 0)),
        breath = here && !cooks && !off && Math.sin(t * 2.4 + a.phase * 20) > 0.3 ? 0.5 : 0,
        y = Math.round(a.y) + 1 - breath;
      const sheet = heroSheet(art, a.hero, off ? '#7d7a80' : colourOf(a), s);
      g.save();
      g.globalAlpha = alphaOf(a);
      g.fillStyle = 'rgba(14,6,3,.55)';
      g.beginPath();
      g.ellipse(x, a.y, 15 * s, 4 * s, 0, 0, 7);
      g.fill();
      g.save();
      g.translate(x, y);
      if (flip) g.scale(-1, 1);
      if (off) g.filter = 'brightness(.8) saturate(.45)';
      g.drawImage(
        sheet.canvas,
        pose * sheet.w,
        0,
        sheet.w,
        sheet.h,
        -sheet.w / 4,
        -sheet.h / 2,
        sheet.w / 2,
        sheet.h / 2,
      );
      // The harder it thinks, the bigger its hat. `low`: rows are close on a phone, a tall hat would hide those behind.
      if (hat) {
        const { k, at } = heads[a.hero],
          { height } = art.hats,
          w = 30 * k * s,
          tall = (height / 2) * k * s * (layout.vertical && !layout.big ? low : 1);
        g.drawImage(
          art.hats,
          (hat - 1) * 60,
          0,
          60,
          height,
          at[pose][0] * s - w / 2,
          at[pose][1] * s - tall,
          w,
          tall,
        );
      }
      g.restore();
      if (seated) table(a.x + dir * 13 * s, a.y + 3, dir, s, t, a.phase, levelOf(a.item), a.hero);
      if (cooks) bubble(a, x, hat);
      if (a.run) parcel({ g, R, INK, art, x, y, s, flip });
      if (here && !a.vanish) state(a, t, y);
      g.restore();
    }
    // Free tables stay in place, cold; closed ones are piled with sacks.
    function stations(shut, actors) {
      const { art, layout } = scene(),
        busy = new Set(
          actors
            .filter((a) => a.kind === 'work' && !a.vanish && !a.path.length)
            .map((a) => a.home.x + ' ' + a.home.y),
        );
      return layout.seats
        .filter(({ x, y }) => !busy.has(x + ' ' + y))
        .map(({ x, y, dir, scale: s }) => ({
          x,
          y: y + 3,
          draw: () => {
            g.globalAlpha = 0.6;
            if (shut.some((q) => q.x === x && q.y === y))
              g.drawImage(
                art.props,
                5 * 108,
                0,
                108,
                108,
                Math.round(x - 25 * s),
                Math.round(y + 5 - 50 * s),
                50 * s,
                50 * s,
              );
            else table(x + dir * 13 * s, y + 3, dir, s);
            g.globalAlpha = 1;
          },
        }));
    }
    return { actor, stations, back() {} };
  };
