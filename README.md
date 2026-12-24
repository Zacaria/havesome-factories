<div align="center">

<img src="docs/img/hero.png" alt="The Forge and Queue scenes, with a fictional team at work" width="100%">

# havesome-factories

**See your agents at work.**
You give a state, a factory draws it and animates what changed since the previous one. It runs in any page or app that has React.

![version](https://img.shields.io/github/v/tag/Zacaria/havesome-factories?label=version&color=126557&labelColor=1a2926)
![React](https://img.shields.io/badge/React-%E2%89%A518%20or%20Preact-126557?labelColor=1a2926)
![licence](https://img.shields.io/badge/licence-MIT-126557?labelColor=1a2926)

[Live demo](https://zacaria.github.io/havesome-factories/?factory=forge) · [Use it](#use-it) · [Contract](#contract) · [Update by version](#update-by-version) · [Decisions](docs/decisions.md) · [Releases](https://github.com/Zacaria/havesome-factories/releases)

</div>

## Use it

Download `havesome-factories.js` from a [release](https://github.com/Zacaria/havesome-factories/releases). It is one readable ES module, images included, with no dependency. You provide React (18 or later, or `preact/compat`).

```js
import React from 'react'
import { HavesomeFactories } from './havesome-factories.js'

const { css, factories, version, withReact } = HavesomeFactories
const Factory = withReact(React)            // once, outside your components
document.head.append(Object.assign(document.createElement('style'), { textContent: css }))

React.createElement(Factory, {
  factory: 'queue',
  state: {
    slots: 4,
    cards: [
      { id: 'a1', room: 'work', title: 'Write the welcome email', project: 'shop' },
      { id: 'b2', room: 'ready' }
    ],
    projects: { shop: { name: 'Corner Shop' } }
  },
  onCard: card => openCard(card.id)
})
```

`factories` lists `{ id, name, options }` for each scene, so a host can fill its own selector. The file can also be pasted whole into another ES module: it declares and exports a single name, `HavesomeFactories`.

## Factories

A factory never calls a network and knows nothing about a Kanban board or Hermes. The host reads its own data, builds the state, and handles clicks, lists and settings.

| Factory | What you see | Optional card fields it uses |
|---|---|---|
| `queue` | A house seen from above: robots wait outside, work at a desk, then leave with a parcel | `title`, `project`, `activity`, `about` |
| `forge` | A night roof in Neo-Tokyo: each card is a hero in its project's colour, and the hero depends on the model. At work it fights a drone on the open roof. Walls close the other zones: ready cards wait behind a glass railing, scheduled ones sleep behind bricks. Paper screens light up when a card waits on you and calls with « ! »; blocked cards stand behind a barricade. Heroes go from one zone to the other by the doors. A violet halo behind the head shows how hard a card thinks | `title`, `project`, `activity`, `about`, `model`, `aura`, `thinking` |
| `trattoria` | A warm Italian kitchen, with the Forge's zones and doors. Each card is a cook in its project's apron. The dish depends on the model and grows with the turns, a bubble shows what the card does, and the harder it thinks, the bigger the hat. A delivery leaves with its pizza boxes | `title`, `project`, `activity`, `about`, `model`, `turns`, `aura`, `thinking` |
| `bistrot` | A French restaurant kitchen in steel and copper. The same rules with other cooks: a copper pot that grows with the turns, a pleated hat that gets taller with the thinking, and a silver cloche for a delivery | `title`, `project`, `activity`, `about`, `model`, `turns`, `aura`, `thinking` |
| `workshop` | The Queue's rooms with a robot per model, its project's logo on the chest. Its pile of screens shows what it does and grows with its turns: 1, 2 from 20 turns, 3 from 50, red from 100. It writes neither the model nor the turn count: your `onCard` can show them. The same violet halo shows how hard a card thinks | `title`, `project`, `activity`, `about`, `model`, `turns`, `aura`, `thinking` |

<img src="docs/img/queue.gif" alt="Queue: a delivered card leaves with its parcel while another one starts" width="100%">

<img src="docs/img/forge.png" alt="Forge: heroes fighting drones on a night roof, each in its project's colour, some with a violet halo behind the head, with a glass railing and a brick wall on the left, lit paper screens and a red and white barricade on the right" width="100%">

<img src="docs/img/trattoria.png" alt="Trattoria: cooks in coloured aprons behind marble tables, with spaghetti, pizzas, lasagne and ice cream of different sizes, hats from flat to huge, and a bubble over each head" width="100%">

<img src="docs/img/bistrot.png" alt="Bistrot: cooks behind steel tables, with copper pots of different sizes, pleated hats from low to very tall, and a bubble over each head" width="100%">

<img src="docs/img/workshop.png" alt="Workshop: robots of five shapes at their desks, each with its project's logo on the chest and one to three screens, some with a violet halo behind the head" width="100%">

<sub>Demo data. All five play in the [live demo](https://zacaria.github.io/havesome-factories/), published from `main`.</sub>

## Contract

### Props of `Factory`

| Prop | Required | Meaning |
|---|---|---|
| `factory` | no | `queue`, `forge`, `trattoria`, `bistrot` or `workshop`. Unknown or missing: `queue` |
| `state` | no | See below. Missing: an empty factory with its free stations |
| `labels` | no | Texts to replace, see below |
| `options` | no | `{ project: false }` ignores a field the factory declares in its `options`, as if no card had it |
| `big` | no | Enlarged drawing with targets of 44 px at least. Everybody is shown: the drawing grows and the host scrolls |
| `onCard(card)` | no | A card was pressed; you get your own card object back. Without it, cards are not buttons |
| `onMore()` | no | « +N » was pressed. Without it, « +N » is plain text |
| `onError(error)` | no | A scene could not load its images. The queue is already drawn instead, with a retry button |

### State

| Field | Required | Meaning and fallback |
|---|---|---|
| `slots` | no | Stations that take a new card. Fallback: one per card at work. `0`: no new card is taken |
| `closedSlots` | no | Extra stations drawn closed. Fallback: none |
| `cards` | no | The cards, in order. Fallback: none |
| `done` | no | Ids delivered since the previous state: they leave with a parcel. A card that disappears without being here simply leaves |
| `delivered` | no | How many cards were delivered, shown at the Workshop's exit. Nothing without it |
| `later` | no | Scheduled cards you did not list: shown as « +N » |
| `projects` | no | By project key: `{ name, logo, colour }`, all optional. `logo` is an image URL (use a `data:` URL to load nothing), `colour` a plain CSS colour such as `#e8565c` |

| Card field | Required | Meaning and fallback |
|---|---|---|
| `id` | yes | Stable and unique: follows a card from one state to the next |
| `room` | yes | `ready`, `scheduled`, `work`, `mine` (waits on the owner) or `blocked`. A card in another room is not drawn |
| `title` | no | Read on hover and by screen readers |
| `project` | no | Key that groups cards: colour, initials, logo. Without it, a colour from the card's id and no logo |
| `activity` | no | At work: `write`, `run`, `read`, `browse`, `delegate`, `think` or `idle`. Fallback: `think` |
| `stale` | no | At work, without news: the character stops |
| `status` | no | Your own words for the card's situation (« blocked since 14:05 »). Fallback: the label of its room |
| `about` | no | `{ name, links: [{ kind, url, label }] }` opens a bubble with the project's name, then one line per public link, with a globe or the GitHub mark (`kind`: `site` or `github`); without `label`, the address is shown. Only HTTP(S) links are used. `{ private: true }` opens a bubble with a padlock. Nothing without it |
| `model` | no | `haiku`, `sonnet`, `opus`, `gpt` or `other`. The Forge's hero: courier on skates, swordsman, floating medium, mecha, and a monk for `other`, anything else or nothing. The Workshop's robot: drone, two legs, tracks, jointed arm, and a small robot for the rest. The kitchens' cook: a kitchen hand, a cook, a grandmother, a robot, and a stout chef for the rest |
| `turns` | no | How many turns the card took. The Workshop piles up its screens with it and the kitchens fill up their dish, without writing the number. Fallback: they follow `aura` |
| `aura` | no | `0` to `3`: under 20 turns, 20+, 50+, 100+. The Forge's flames: none, yellow sparks, orange flames, red flames with lightning. When `turns` is missing, the Workshop's screens (1, 2, 3, 3 in red) and the four sizes of the kitchens' dish. Fallback: `0` |
| `thinking` | no | How hard the card thinks: `1` light, `2` normal, `3` intense. At work only, a violet halo behind the head: dots, a whole ring, then a ring with rays; in the kitchens a low, a tall, then a huge hat instead. Screen readers and the tooltip say it after the status. You set the level: the factory measures nothing. Missing or anything else: no halo, no hat |

The bubble opens on hover (it closes when the mouse leaves), on keyboard focus (Tab goes through the links one after another then returns to the robot, Escape closes) and on touch. On touch, when `onCard` is also set, the first press opens the bubble and the second one the card.

### Labels

Every label has an English fallback. `{count}` and `{slots}` are replaced.

| Label | Fallback | Label | Fallback |
|---|---|---|---|
| `ready` | Ready · {count} | `more` | {count} more, enlarge to see them |
| `scheduled` | Scheduled · {count} | `later` | {count} more scheduled later |
| `work` | At work · {count} | `closes` | closes after this card |
| `workOf` | At work · {count}/{slots} | `private` | Private |
| `mine` | Waiting on you · {count} | `projects` | Projects |
| `blocked` | Other blocked · {count} | `allProjects` | Show every project |
| `exit` | Exit | `failed` | This scene could not load: the queue is shown instead. |
| `statusReady`, `statusScheduled`, `statusWork`, `statusMine`, `statusBlocked` | ready, scheduled, at work, waiting on you, blocked | `retry` | Retry |
| `delivered` | Done | `free` | free |
| `thinkingLight`, `thinkingNormal`, `thinkingIntense` | light thinking, normal thinking, intense thinking | | |

### Colours

Set these CSS variables on a parent; each has a fallback that follows the page's light or dark `color-scheme`: `--factory-ink`, `--factory-muted`, `--factory-bg`, `--factory-panel`, `--factory-line`, `--factory-line-strong`, `--factory-accent`, `--factory-ok`, `--factory-yellow`, `--factory-green`, `--factory-blue`, `--factory-purple`, `--factory-red`, `--factory-radius-chip`, `--factory-radius-control`, `--factory-font`, `--factory-mono`.

A logo may have any shape: the Workshop shows it whole on a square, dark or light depending on which one its edge shows on. An image from another site that does not allow reading (CORS) gets a grey square.

The scenes keep moving under « Reduce motion », slowly and without flashes. The drawing of the Forge and of the kitchens pauses when off screen or in a hidden tab.

The factory remembers which card sits where, so an enlarged copy shows the same places. If your state can hold something unexpected, wrap `Factory` in your own error boundary.

## Update by version

A host pins one exact version and its fingerprint, and ships that file. Nothing is downloaded at run time.

```sh
curl -fLO https://github.com/Zacaria/havesome-factories/releases/download/v0.7.0/havesome-factories.js
sha256sum havesome-factories.js   # compare with SHA256SUMS in the same release
```

To update, change the number and the fingerprint, then ship your host. Patch: a fix. Minor: a new factory, field or label; until 1.0 it may also change the contract, and the release notes say so.

## Develop

```sh
npm ci
npm run demo     # fictional team on http://localhost:4173
npm test         # builds, then checks the contract and every scene in a browser
```

To release: `npm version minor --sign-git-tag -m "Release %s"`, then `git push --follow-tags`. The tag runs the tests and publishes the file and its fingerprint.

To add a factory: draw it in `src/`, declare its `id`, `name` and `options` in `src/index.js`, and give every optional field a fallback. For another look of the Forge or the kitchens, write a theme like `src/bistrot.js`: the engine stays the same.
