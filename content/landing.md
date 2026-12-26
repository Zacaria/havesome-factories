# Landing page text

<!--
For the builder.
- Publish the text outside HTML comments. Comments are build notes.
- One section is one screen: title, one sentence, one visual. Closed details are folded by default.
- Visuals are the real scenes from v0.8.0, with fictional data.
- Build the scene list and the capabilities table from `HavesomeFactories.factories`.
- Blocks marked "run" or "save" get a copy button.
-->

## Page

- Title: havesome-factories · See your agents at work
- Description: A React component that draws your agents as a small animated team, and shows which one is waiting on you.
- Navigation: Scenes · Inputs · Capabilities · Install · GitHub
- Copy button: Copy
- After copying: Copied

## Hero

<!-- Visual: a live scene with one card moving to "Waiting on you". -->

# See your agents at work.

Know which one is waiting on you.

A React component that works in any page or app with React 18 or later, or Preact.

[Install](#install) · [Live demo](playground/)

MIT licence · One file, no dependency · You bring React

## What it is

<!-- Visual: the Queue. A delivered card leaves with its parcel while another one starts. -->

### Your cards become a team

You give it your cards, and it draws them as a small animated team that plays what changed since last time.

## Scenes

<!-- Visual: one large live scene with a switcher that stays in view. Show the line of the selected scene. -->

### Pick where your team works

- **Robot House** (`queue`): a house seen from above, where robots wait outside, work at a desk, then leave with a parcel.
- **Neo-Tokyo Rooftop** (`forge`): a night roof in Neo-Tokyo, where each hero fights a drone while at work.
- **Italian Kitchen** (`trattoria`): a warm Italian kitchen, where a delivery leaves as pizza boxes.
- **French Kitchen** (`bistrot`): a French kitchen in steel and copper, where a delivery leaves under a silver cloche.
- **Robot Workshop** (`workshop`): robots at their desks, each with its project's logo on its chest.

## Inputs

<!-- Visual: the code beside the scene it draws. Highlight a card and its character together. -->

### Start with two fields

A card needs an `id` and a `room`, and every other field adds a detail.

```js
const state = {
  cards: [
    { id: 'a1', room: 'work' },
    { id: 'b2', room: 'mine' }
  ]
}
```

<details>
<summary>All inputs</summary>

**Component props**

| Prop | What it does |
|---|---|
| `factory` | Picks the scene. Default: `queue` |
| `state` | The cards and everything around them |
| `capabilities` | Turns details off |
| `labels` | Replaces the texts |
| `big` | Enlarges the drawing |
| `onCard` | Runs when a card is pressed, with your card object |
| `onMore` | Runs when « +N » is pressed |
| `onError` | Runs when a scene cannot load its images |

**State**

| Field | What it holds |
|---|---|
| `cards` | Your cards, in order |
| `slots` | Stations that take a new card |
| `closedSlots` | Extra stations drawn closed |
| `done` | Ids delivered since the previous state |
| `delivered` | Number of cards delivered |
| `later` | Number of scheduled cards you did not list |
| `projects` | `{ name, logo, colour }` for each project key |

**Card**

| Field | What it holds |
|---|---|
| `id` | Required. Unique, and the same from one state to the next |
| `room` | Required. `ready`, `scheduled`, `work`, `mine` (waiting on you) or `blocked` |
| `title` | Read on hover and by screen readers |
| `status` | Your own words for where the card stands |
| `stale` | No news from a card at work: its character stops |
| `project` | Groups cards by colour, initials and logo |
| `activity` | `write`, `run`, `read`, `browse`, `delegate`, `think` or `idle` |
| `about` | `{ name, links: [{ kind, url, label }] }` or `{ private: true }` |
| `model` | `haiku`, `sonnet`, `opus`, `gpt` or `other` |
| `turns` | Number of turns the card took |
| `thinking` | `1`, `2` or `3` |

[Full API](https://github.com/Zacaria/havesome-factories/blob/v0.8.0/docs/api.md)

</details>

## Capabilities

<!-- Visual: one switch per capability, acting on a live scene. A switch the scene cannot show is disabled. -->

### Show only what you want to see

Each scene shows what it can and ignores the rest, so the same state works in all of them.

| Capability | Robot House | Neo-Tokyo Rooftop | Italian Kitchen | French Kitchen | Robot Workshop |
|---|---|---|---|---|---|
| `project` | Yes | Yes | Yes | Yes | Yes |
| `activity` | Yes | `idle` only | Yes | Yes | Yes |
| `about` | Yes | Yes | Yes | Yes | Yes |
| `model` | No | Yes | Yes | Yes | Yes |
| `turns` | No | Yes | Yes | Yes | Yes |
| `thinking` | No | Yes | Yes | Yes | Yes |
| `delivered` | No | No | No | No | Yes |

Turn one off:

```jsx
<Factory factory="forge" state={state} capabilities={{ thinking: false }} />
```

## Install

<!-- Visual: the three steps, then the scene that the example draws. -->

### Running in three steps

Download one file, add one page, and serve the folder.

**1. Download the file** (run)

```sh
curl -fLO https://github.com/Zacaria/havesome-factories/releases/download/v0.8.0/havesome-factories.js
```

**2. Add `index.html` next to it** (save)

```html
<!doctype html>
<meta charset="utf-8">
<div id="team"></div>
<script type="module">
  import React from 'https://esm.sh/react@19'
  import { createRoot } from 'https://esm.sh/react-dom@19/client'
  import { HavesomeFactories } from './havesome-factories.js'

  const Factory = HavesomeFactories.withReact(React) // once, outside your components

  createRoot(document.getElementById('team')).render(React.createElement(Factory, {
    factory: 'trattoria',
    state: {
      slots: 4,
      cards: [
        { id: 'a1', room: 'work', title: 'Write the welcome email', project: 'shop', activity: 'write', model: 'opus', turns: 34, thinking: 3 },
        { id: 'b2', room: 'mine', title: 'Choose the photo', project: 'shop' },
        { id: 'c3', room: 'ready' }
      ],
      projects: { shop: { name: 'Corner Shop', colour: '#e8565c' } }
    },
    onCard: card => alert(card.title || card.id)
  }))
</script>
```

**3. Serve the folder** (run)

```sh
python3 -m http.server
```

Open http://localhost:8000.

<details>
<summary>Check the file</summary>

(run)

```sh
curl -fLO https://github.com/Zacaria/havesome-factories/releases/download/v0.8.0/SHA256SUMS
sha256sum -c SHA256SUMS
```

</details>

## Contribute

<!-- Visual: the same cards shown in two scenes side by side. -->

### Draw the next scene

A new scene or a new look is welcome.

(run)

```sh
git clone https://github.com/Zacaria/havesome-factories.git
cd havesome-factories
npm ci
npm run demo
```

The demo runs a fictional team at http://localhost:4173/playground/.

[How to add a scene](https://github.com/Zacaria/havesome-factories/blob/main/docs/develop.md) · [Open an issue](https://github.com/Zacaria/havesome-factories/issues)

## Footer

[GitHub](https://github.com/Zacaria/havesome-factories) · [API](https://github.com/Zacaria/havesome-factories/blob/v0.8.0/docs/api.md) · [Releases](https://github.com/Zacaria/havesome-factories/releases) · [Decisions](https://github.com/Zacaria/havesome-factories/blob/main/docs/decisions.md) · MIT licence
