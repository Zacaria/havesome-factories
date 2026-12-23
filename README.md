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
| `forge` | A night roof in Neo-Tokyo: each card is a hero in its project's colour, and the hero depends on the model. At work it fights a drone, waiting on you it calls with « ! », blocked it stands behind red bars | `title`, `project`, `activity`, `about`, `model`, `aura` |

<img src="docs/img/queue.gif" alt="Queue: a delivered card leaves with its parcel while another one starts" width="100%">

<img src="docs/img/forge.png" alt="Forge: heroes fighting drones on a night roof, each in its project's colour, with the cards that wait and the blocked ones on the right" width="100%">

<sub>Demo data. Both play in the [live demo](https://zacaria.github.io/havesome-factories/), published from `main`.</sub>

## Contract

### Props of `Factory`

| Prop | Required | Meaning |
|---|---|---|
| `factory` | no | `queue` or `forge`. Unknown or missing: `queue` |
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
| `about` | no | `{ name, url }` opens a bubble with the project's name and a link; `{ private: true }` a bubble with a padlock. Nothing without it |
| `model` | no | `haiku`, `sonnet`, `opus`, `gpt` or `other`. The Forge's hero: courier on skates, swordsman, floating medium, mecha, and a monk for `other`, anything else or nothing |
| `aura` | no | `0` to `3`: under 20 turns, 20+, 50+, 100+. The Forge's flames: none, yellow sparks, orange flames, red flames with lightning. Fallback: `0` |

The bubble opens on hover (it closes when the mouse leaves), on keyboard focus (Tab then reaches the link, Escape closes) and on touch. On touch, when `onCard` is also set, the first press opens the bubble and the second one the card.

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

### Colours

Set these CSS variables on a parent; each has a fallback that follows the page's light or dark `color-scheme`: `--factory-ink`, `--factory-muted`, `--factory-bg`, `--factory-panel`, `--factory-line`, `--factory-line-strong`, `--factory-accent`, `--factory-ok`, `--factory-yellow`, `--factory-green`, `--factory-blue`, `--factory-purple`, `--factory-radius-chip`, `--factory-radius-control`, `--factory-font`, `--factory-mono`.

The scenes keep moving under « Reduce motion », slowly and without flashes. The Forge's drawing pauses when off screen or in a hidden tab.

The factory remembers which card sits where, so an enlarged copy shows the same places. If your state can hold something unexpected, wrap `Factory` in your own error boundary.

## Update by version

A host pins one exact version and its fingerprint, and ships that file. Nothing is downloaded at run time.

```sh
curl -fLO https://github.com/Zacaria/havesome-factories/releases/download/v0.1.0/havesome-factories.js
sha256sum havesome-factories.js   # compare with SHA256SUMS in the same release
```

`0.1.0` still has the previous Forge. The Neo-Tokyo roof is in [`0.2.0-beta.1`](https://github.com/Zacaria/havesome-factories/releases/tag/v0.2.0-beta.1).

To update, change the number and the fingerprint, then ship your host. Patch: a fix. Minor: a new factory, field or label; until 1.0 it may also change the contract, and the release notes say so.

## Develop

```sh
npm ci
npm run demo     # fictional team on http://localhost:4173
npm test         # builds, then checks the contract and both scenes in a browser
```

To release: `npm version minor --sign-git-tag -m "Release %s"`, then `git push --follow-tags`. The tag runs the tests and publishes the file and its fingerprint.

To add a factory: draw it in `src/`, declare its `id`, `name` and `options` in `src/index.js`, and give every optional field a fallback.
