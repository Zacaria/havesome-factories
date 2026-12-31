// The landing page's moving parts. The text is in the page already, written by page.mjs.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { animate } from 'motion';
import {
  Factory,
  answer,
  ask,
  bayer,
  card,
  deliver,
  ditherCanvas,
  hash,
  noise,
  projects,
  rgb,
  scenes,
  stateOf,
  team,
  wait,
} from './shared.jsx';

const nameOf = (id) => scenes.find((s) => s.id === id).name;
const mount = (id, node) => createRoot(document.getElementById(id)).render(node);
// Is this element on screen, give or take `margin`?
function useSeen(ref, margin = '0px') {
  const [seen, setSeen] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Observe the mounted element once; changing dependencies would restart the scene.
  useEffect(() => {
    const io = new IntersectionObserver((list) => setSeen(list.at(-1).isIntersecting), {
      rootMargin: margin,
    });
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return seen;
}
// Runs `step` every `ms` while the element is on screen.
function useStory(ref, step, ms, on = true) {
  const seen = useSeen(ref),
    last = useRef(step);
  last.current = step;
  // biome-ignore lint/correctness/useExhaustiveDependencies: Keep the story timer stable while its callback updates through a ref.
  useEffect(() => {
    if (!seen || !on) return;
    const timer = setInterval(() => last.current(), ms);
    return () => clearInterval(timer);
  }, [seen, on]);
}
// A real scene, drawn once the reader comes near it.
function Scene({ className = '', ...props }) {
  const ref = useRef(null),
    near = useSeen(ref, '500px 0px'),
    once = useRef(false);
  once.current ||= near;
  return (
    <div ref={ref} className={'scene ' + className}>
      {once.current ? <Factory {...props} /> : <div className="wait" />}
    </div>
  );
}
// The scenes as tabs: arrows, Home and End move between them.
function Tabs({ className, label, value, onPick, numbers }) {
  const key = (e) => {
    const i = FLOORS.indexOf(value),
      to = {
        ArrowRight: i + 1,
        ArrowDown: i + 1,
        ArrowLeft: i + 4,
        ArrowUp: i + 4,
        Home: 0,
        End: 4,
      }[e.key];
    if (to == null) return;
    e.preventDefault();
    onPick(FLOORS[to % 5]);
    e.currentTarget.children[to % 5].focus();
  };
  return (
    <div className={className} role="tablist" aria-label={label} onKeyDown={key}>
      {FLOORS.map((id, i) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={id === value}
          tabIndex={id === value ? 0 : -1}
          onClick={() => onPick(id)}
        >
          {numbers && <b>{5 - i}</b>}
          {nameOf(id)}
        </button>
      ))}
    </div>
  );
}

const FLOORS = ['forge', 'bistrot', 'trattoria', 'workshop', 'queue'],
  phone = matchMedia('(max-width:900px)').matches;
// The tower of the first view: five floors, three on a phone.
const TOWER = phone ? FLOORS.slice(0, 3) : FLOORS,
  ORDER = phone ? [0, 2, 1] : [0, 2, 1, 3, 0, 4];
let lit = null;

function Tower() {
  const [teams, setTeams] = useState(() =>
      TOWER.map((_, i) => team({ from: 1 + i * 17, mine: i === 1 ? 1 : 0 })),
    ),
    [calls, setCalls] = useState(1);
  const floors = useRef([]),
    cabin = useRef(null),
    at = useRef(0),
    pressed = useRef(() => {});
  const change = (f, how) => setTeams((all) => all.with(f, how(all[f])));
  const ride = async (f) => {
    const y =
        floors.current[f].offsetTop +
        floors.current[f].offsetHeight -
        cabin.current.offsetHeight -
        8,
      far = Math.abs(at.current - f);
    at.current = f;
    await animate(cabin.current, { y }, { duration: 0.9 + far * 0.55, ease: [0.45, 0, 0.2, 1] });
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: Run the elevator story once rather than restarting it on renders.
  useEffect(() => {
    let on = true;
    (async () => {
      await ride(0);
      for (let n = 0, f = 1; on; f = ORDER[n++ % ORDER.length]) {
        if (n) {
          change(f, ask);
          setCalls(f);
        }
        await Promise.race([
          wait(n ? 5200 : 2400),
          new Promise((ok) => {
            pressed.current = (to) => {
              if (to === f) ok();
              else ride(to);
            };
          }),
        ]);
        pressed.current = () => {};
        await ride(f);
        await wait(700);
        change(f, answer);
        setCalls(null);
        await wait(3400);
      }
    })();
    return () => {
      on = false;
    };
  }, []);
  useEffect(() => {
    lit = calls == null ? null : floors.current[calls];
  }, [calls]);
  return (
    <>
      <div className="roof" aria-hidden="true">
        <svg
          aria-hidden="true"
          viewBox="0 0 700 84"
          preserveAspectRatio="xMidYMax slice"
          shapeRendering="crispEdges"
        >
          <path
            fill="#22324a"
            d="M40 40h64v34H40zM48 32h48v8H48zM46 74h6v10h-6zM92 74h6v10h-6zM330 54h120v30H330zM600 0h4v84h-4zM586 16h32v3h-32zM590 30h24v3h-24zM520 62h40v22h-40zM0 78h700v6H0z"
          />
          <path
            fill="#31455f"
            d="M40 46h64v3H40zM40 58h64v3H40zM338 62h30v4h-30zM338 70h30v4h-30zM380 62h30v4h-30zM380 70h30v4h-30z"
          />
          <path fill="#ff6f61" d="M599 0h6v6h-6z" />
        </svg>
      </div>
      <div className="shaft">
        <div className="cabin" ref={cabin}>
          <i />
          You
        </div>
      </div>
      <div className="floors">
        {TOWER.map((id, i) => (
          <section
            key={id}
            className={'floor' + (calls === i ? ' calls' : '')}
            ref={(el) => {
              floors.current[i] = el;
            }}
          >
            <button className="plate" type="button" onClick={() => pressed.current(i)}>
              <b>{5 - i}</b>
              {nameOf(id)}
              <span>{calls === i && 'Waiting on you'}</span>
            </button>
            <Scene
              factory={id}
              state={stateOf(teams[i], projects)}
              onCard={() => pressed.current(i)}
            />
          </section>
        ))}
      </div>
    </>
  );
}
mount('tower', <Tower />);

// What it is: the first card of the pile flies to the house and becomes a robot.
function Deal() {
  const box = useRef(null),
    pile = useRef(null),
    seen = useSeen(box),
    [t, setT] = useState(() => team({ from: 3, work: 4, ready: 1 })),
    now = useRef(t);
  now.current = t;
  useEffect(() => {
    if (!seen) return;
    let on = true;
    (async () => {
      for (await wait(900); on; await wait(3600)) {
        const { turn, mine } = now.current;
        if (mine.length && turn % 3 === 0) {
          setT(answer(now.current));
          await wait(3600);
          if (!on) return;
        }
        const first = pile.current.firstElementChild,
          door = box.current.querySelector('.label-ready');
        if (!door) continue;
        const a = first.getBoundingClientRect(),
          b = door.getBoundingClientRect();
        await animate(
          first,
          {
            x: b.left + 30 - a.left - a.width / 2,
            y: b.bottom + 34 - a.top - a.height / 2,
            scale: 0.16,
            rotate: -8,
          },
          { duration: 1.1, ease: [0.5, 0, 0.3, 1] },
        );
        if (!on) {
          animate(first, { x: 0, y: 0, scale: 1, rotate: 0 }, { duration: 0 });
          return;
        }
        setT(now.current.turn % 3 === 1 ? ask(now.current) : deliver(now.current));
        animate(pile.current, { x: [a.width + 14, 0] }, { duration: 0.6, ease: 'easeOut' });
      }
    })();
    return () => {
      on = false;
    };
  }, [seen]);
  return (
    <div ref={box}>
      <div className="pile" ref={pile} aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => card(t.next + i)).map((c) => (
          <div key={c.id} className="card" style={{ '--tone': projects[c.project].colour }}>
            <b>{c.title}</b>
            <span>{projects[c.project].name}</span>
          </div>
        ))}
      </div>
      <div className="frame">
        <Scene factory="queue" state={stateOf(t, projects)} />
      </div>
    </div>
  );
}
mount('deal', <Deal />);

// Scenes: the lift closes its doors, changes floor, opens again. The team stays the same.
function Lift() {
  const box = useRef(null),
    doors = useRef(null),
    want = useRef('forge'),
    riding = useRef(false),
    [picked, setPicked] = useState('forge'),
    [at, setAt] = useState('forge'),
    [t, setT] = useState(() => team({ from: 40, mine: 1, ready: 3, work: phone ? 6 : 14 }));
  useStory(box, () => setT(t.mine.length > 1 ? answer(t) : ask(t)), 4200);
  useEffect(() => {
    document.querySelectorAll('[data-scene]').forEach((li) => {
      li.hidden = li.dataset.scene !== picked;
    });
  }, [picked]);
  const slide = (open) =>
    Promise.all(
      [...doors.current.children].map((door, i) =>
        animate(
          door,
          { x: open ? (i ? '101%' : '-101%') : '0%' },
          { duration: 0.55, ease: [0.5, 0, 0.3, 1] },
        ),
      ),
    );
  const go = async (id) => {
    setPicked(id);
    want.current = id;
    if (riding.current) return;
    riding.current = true;
    for (let shown = at; shown !== want.current; ) {
      await slide(false);
      shown = want.current;
      setAt(shown);
      await wait(450);
      await slide(true);
    }
    riding.current = false;
  };
  return (
    <div className="lift">
      <Tabs className="panel" label="Scenes" value={picked} onPick={go} numbers />
      <div className="frame" ref={box} role="tabpanel" aria-label={nameOf(picked)}>
        <Scene factory={at} state={stateOf(t, projects)} />
        <div className="doors" ref={doors} aria-hidden="true">
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}
mount('lift', <Lift />);

// Inputs: a state that can be edited, beside the scene it draws. It types itself until the reader takes over.
const VALUES = {
    room: ['work', 'mine', 'ready', 'scheduled', 'blocked'],
    project: ['shop', 'bus', 'garden', 'light', 'tide'],
    model: ['haiku', 'sonnet', 'opus', 'gpt', 'other'],
    turns: [8, 34, 71, 128],
    thinking: [1, 2, 3],
    activity: ['write', 'run', 'read', 'browse', 'delegate', 'think', 'idle'],
  },
  FIELDS = Object.keys(VALUES).slice(1);
const START = [
  {
    id: 'a1',
    room: 'work',
    project: 'shop',
    model: 'opus',
    turns: 128,
    thinking: 3,
    activity: 'write',
  },
  {
    id: 'b2',
    room: 'mine',
    project: 'bus',
    model: 'sonnet',
    turns: 34,
    thinking: 2,
    activity: 'read',
  },
];
const SCRIPT = [
  ...FIELDS.map((f) => ({ show: f })),
  { card: 1, room: 'work' },
  { card: 0, room: 'mine' },
  { card: 0, room: 'work' },
  { reset: true },
];
function Bench() {
  const box = useRef(null),
    at = useRef(0),
    [cards, setCards] = useState(START),
    [on, setOn] = useState([]),
    [hot, setHot] = useState('a1'),
    [auto, setAuto] = useState(true);
  const set = (i, field, value) => {
    setCards((all) => all.with(i, { ...all[i], [field]: value }));
    setHot(START[i].id);
  };
  useStory(
    box,
    () => {
      const step = SCRIPT[at.current++ % SCRIPT.length];
      if (step.reset) {
        setCards(START);
        setOn([]);
      } else if (step.show) setOn((all) => [...all, step.show]);
      else set(step.card, 'room', step.room);
    },
    2600,
    auto,
  );
  const shown = cards.map((c) =>
      Object.fromEntries(
        Object.entries(c).filter(([k]) => k === 'id' || k === 'room' || on.includes(k)),
      ),
    ),
    used = [...new Set(cards.map((c) => c.project))];
  const value = (c, i, k) => (
    <>
      <span>{k}: </span>
      {typeof c[k] === 'string' && "'"}
      <select
        aria-label={`${k} of ${c.id}`}
        value={c[k]}
        onChange={(e) =>
          set(
            i,
            k,
            VALUES[k].find((v) => String(v) === e.target.value),
          )
        }
      >
        {VALUES[k].map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
      {typeof c[k] === 'string' && "'"}
    </>
  );
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: The wrapper observes bubbled interaction from its interactive children.
    <div
      className="bench"
      ref={box}
      onPointerDown={() => setAuto(false)}
      onKeyDown={() => setAuto(false)}
    >
      <div>
        {/* biome-ignore lint/a11y/useSemanticElements: The labelled button group avoids fieldset layout changes. */}
        <div className="fields" role="group" aria-label="Fields of a card">
          {FIELDS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={on.includes(f)}
              onClick={() => setOn(on.includes(f) ? on.filter((x) => x !== f) : [...on, f])}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="code live">
          <pre>
            <code>
              <span className="line">
                <span className="kw">const</span> state = {'{'}
              </span>
              <span className="line">{'  cards: ['}</span>
              {shown.map((c, i) => (
                <span
                  key={c.id}
                  className={'line' + (hot === c.id ? ' hot' : '')}
                  onPointerEnter={() => setHot(c.id)}
                >
                  {'    { id: '}
                  <span className="str">'{c.id}'</span>
                  {Object.keys(c)
                    .slice(1)
                    .map((k) => (
                      <React.Fragment key={k}>
                        {', '}
                        <wbr />
                        {value(c, i, k)}
                      </React.Fragment>
                    ))}
                  {' }' + (i ? '' : ',')}
                </span>
              ))}
              <span className="line">{'  ]' + (on.includes('project') ? ',' : '')}</span>
              {on.includes('project') && (
                <>
                  <span className="line">{'  projects: {'}</span>
                  {used.map((p, i) => (
                    <span key={p} className="line">
                      {`    ${p}: { name: `}
                      <span className="str">'{projects[p].name}'</span>, colour:{' '}
                      <span className="str">'{projects[p].colour}'</span>
                      {projects[p].logo && ', logo'}
                      {' }' + (i < used.length - 1 ? ',' : '')}
                    </span>
                  ))}
                  <span className="line">{'  }'}</span>
                </>
              )}
              <span className="line">{'}'}</span>
            </code>
          </pre>
        </div>
      </div>
      <div
        className="frame"
        onPointerOver={(e) => {
          const key = e.target.closest('[data-key]')?.dataset.key;
          if (key) setHot(key);
        }}
      >
        <style>{`#bench .hsf [data-key="${hot}"]:is(.forge-bot,.house-bot){outline:3px solid var(--amber);outline-offset:4px}`}</style>
        <Scene factory="bistrot" state={{ cards: shown, slots: 3, projects }} />
      </div>
    </div>
  );
}
mount('bench', <Bench />);

// Capabilities: what the scene can show, one switch each.
const EFFECTS = JSON.parse(document.getElementById('effects').textContent),
  NAMES = Object.keys(EFFECTS.queue);
const CREW = Array.from({ length: 5 }, (_, i) => ({
  ...card(i + 1),
  model: ['opus', 'sonnet', 'gpt', 'haiku', 'other'][i],
  turns: [128, 34, 71, 8, 112][i],
  thinking: [3, 1, 2, 1, 3][i],
  ...(i === 3 && { activity: 'idle' }),
  room: 'work',
  about: {
    name: projects[card(i + 1).project].name,
    links: [{ kind: 'github', url: 'https://github.com/Zacaria/havesome-factories' }],
  },
}));
CREW.push(
  { ...card(7), room: 'mine' },
  { ...card(9), room: 'ready' },
  { ...card(11), room: 'scheduled' },
);
function Board() {
  const box = useRef(null),
    at = useRef(0),
    [id, setId] = useState('workshop'),
    [off, setOff] = useState(['thinking']),
    [auto, setAuto] = useState(true),
    can = scenes.find((s) => s.id === id).capabilities;
  useStory(
    box,
    () => {
      const list = can.filter((c) => c !== 'about');
      setOff([list[at.current++ % list.length]]);
    },
    3200,
    auto,
  );
  const hidden = can.filter((c) => off.includes(c));
  // The line under the switches is the one to copy.
  useEffect(() => {
    document.querySelector('#off code').textContent =
      `<Factory factory="${id}" state={state}${hidden.length ? ` capabilities={{ ${hidden.map((c) => c + ': false').join(', ')} }}` : ''} />`;
  });
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: The wrapper observes bubbled interaction from its interactive children.
    <div
      className="board"
      ref={box}
      onPointerDown={() => setAuto(false)}
      onKeyDown={() => setAuto(false)}
    >
      <Tabs className="tabs" label="Scene" value={id} onPick={setId} />
      <div>
        {NAMES.map((name) => (
          <button
            key={name}
            type="button"
            className="switch"
            role="switch"
            aria-checked={can.includes(name) && !off.includes(name)}
            disabled={!can.includes(name)}
            onClick={() =>
              setOff(off.includes(name) ? off.filter((x) => x !== name) : [...off, name])
            }
          >
            <i />
            <b>{name}</b>
            <span>{can.includes(name) ? EFFECTS[id][name] : 'Not in this scene'}</span>
          </button>
        ))}
      </div>
      <div className="frame">
        <Scene
          factory={id}
          state={{ cards: CREW, slots: 5, projects, delivered: 12 }}
          capabilities={Object.fromEntries(hidden.map((c) => [c, false]))}
        />
      </div>
    </div>
  );
}
mount('board', <Board />);

// Contribute: one team, two looks. The line drifts until somebody takes it.
function Split() {
  const box = useRef(null),
    [t, setT] = useState(() => team({ from: 90, mine: 1 })),
    slider = useRef(null),
    [auto, setAuto] = useState(true),
    time = useRef(0);
  useStory(box, () => setT(t.mine.length > 1 ? answer(t) : ask(t)), 4600);
  // Straight to the style: the scenes need no new drawing when the line moves.
  const setCut = (value) => box.current.style.setProperty('--cut', value + '%');
  useStory(
    box,
    () => {
      time.current += 0.05;
      slider.current.value = 50 + 32 * Math.sin(time.current * 0.45);
      setCut(slider.current.value);
    },
    50,
    auto,
  );
  return (
    <div ref={box}>
      <div className="names">
        <span>{nameOf('forge')}</span>
        <span>{nameOf('trattoria')}</span>
      </div>
      <div className="split">
        <Scene factory="forge" state={stateOf(t, projects)} />
        <Scene className="over" factory="trattoria" state={stateOf(t, projects)} />
        <i className="edge" />
      </div>
      <input
        className="cut"
        type="range"
        min="0"
        max="100"
        step="any"
        defaultValue="50"
        ref={slider}
        aria-label="Compare Neo-Tokyo Rooftop and Italian Kitchen"
        onPointerDown={() => setAuto(false)}
        onChange={(e) => {
          setAuto(false);
          setCut(e.target.value);
        }}
      />
    </div>
  );
}
mount('split', <Split />);

document.querySelectorAll('.copy').forEach(
  (button) =>
    void button.addEventListener('click', async () => {
      await navigator.clipboard.writeText(
        button.parentElement.querySelector('code').textContent + '\n',
      );
      button.textContent = 'Copied';
      button.classList.add('done');
      setTimeout(() => {
        button.textContent = 'Copy';
        button.classList.remove('done');
      }, 2000);
    }),
);
const shot = document.querySelector('.window iframe');
shot.addEventListener('load', () => {
  shot.parentElement.classList.add('ready');
  new ResizeObserver(([e]) => {
    if (e.contentRect.height > 100) shot.style.height = Math.ceil(e.contentRect.height) + 16 + 'px';
  }).observe(shot.contentDocument.body);
});
// Below the tower, the reader takes the other lift.
new IntersectionObserver(
  ([e]) =>
    document.body.classList.toggle('riding', e.isIntersecting || e.boundingClientRect.top < 0),
  { rootMargin: '0px 0px -50% 0px' },
).observe(document.querySelector('.base'));

// The sign: each letter's bulbs change shape in turn.
let i = 0;
document.querySelectorAll('h1 span').forEach((line) => {
  line.replaceChildren(
    ...[...line.textContent].map((c) => {
      if (c === ' ') return '\u00a0';
      const bulb = document.createElement('i');
      bulb.className = 'led';
      bulb.style.cssText = `--i:${i++};font-style:normal`;
      bulb.textContent = c;
      return bulb;
    }),
  );
});

const SKY = [
    '#050b1a',
    '#08142b',
    '#0d2342',
    '#15395a',
    '#28586f',
    '#8a6a4a',
    '#e39a3c',
    '#ffc862',
  ].map(rgb),
  CITY = [rgb('#0b1930'), rgb('#060e1e')],
  WINDOW = rgb('#ffcf73'),
  GLOW = rgb('#ffb52e'),
  STAR = rgb('#cfe2ff');
let glow = 0,
  box = null,
  morning = 0,
  quiet = null,
  base = null;
const paint = (x, y, t, w, h, tops) => {
  if (y > base.top / 4 && y < base.bottom / 4 - 1 && x > base.left / 4 && x < base.right / 4 - 1)
    return; // behind the building
  const b = bayer(x, y);
  if (glow > 0.01 && box) {
    const dx = Math.max(box.l - x, 0, x - box.r),
      dy = Math.max(box.t - y, 0, y - box.b),
      d = Math.hypot(dx, dy * 1.5);
    if (glow * 0.5 * Math.exp(-d / 15) > b) return GLOW;
  }
  for (let k = 1; k >= 0; k--)
    if (y > tops[k][x]) {
      const wx = x % 4,
        wy = y % 5,
        cx = x >> 2,
        cy = (y / 5) | 0;
      return wx > 0 &&
        wx < 3 &&
        wy > 1 &&
        wy < 4 &&
        y > tops[k][x] + 2 &&
        noise(cx * 7.3 + k * 50, cy * 5.1 + t * 0.05) > 0.68
        ? WINDOW
        : CITY[k];
    }
  const v = y / h,
    dawn = 0.5 - 0.5 * Math.cos(t / 9),
    level =
      Math.pow(v, 1.7) * (4.7 + dawn * 1.1 + morning * 2.6) +
      Math.max(0, v - 0.8) * 11 +
      (noise(x / 46 + t * 0.05, y / 9) - 0.5) * 2 * v;
  if (
    v < 0.55 &&
    !(x > quiet.left / 4 && x < quiet.right / 4 && y > quiet.top / 4 && y < quiet.bottom / 4) &&
    hash(x, y) > 0.9975 &&
    hash(x + 3, y) * 0.6 + 0.4 * Math.sin(t + x) > 0.1
  )
    return STAR;
  return SKY[Math.max(0, Math.min(7, Math.floor(level + b)))];
};
paint.frame = (t, w, h) => {
  // The night goes by with the page: the sun comes up at the bottom.
  morning = Math.pow(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight), 3);
  base = document.querySelector('.base').getBoundingClientRect();
  quiet = document.querySelector('.pitch').getBoundingClientRect(); // no star behind the text
  glow += ((lit ? 1 : 0) - glow) * 0.12;
  if (lit) {
    const r = lit.getBoundingClientRect();
    box = { l: r.left / 4, r: r.right / 4, t: r.top / 4, b: r.bottom / 4 };
  }
  return [0, 1].map((k) => {
    const tops = [];
    for (let x = 0; x < w; x++) {
      const c = Math.floor((x + k * 9) / (k ? 23 : 15));
      tops.push(h * (k ? 1.01 : 0.95) - hash(c, k + 4) * h * 0.13);
    }
    return tops;
  });
};
ditherCanvas(document.getElementById('sky'), 4, paint);
