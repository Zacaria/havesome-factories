<div align="center">

<img src="docs/img/hero.png" alt="Two scenes with a fictional team at work: heroes on a night roof, and cooks in an Italian kitchen" width="100%">

# havesome-factories

**See your agents at work.**
A React component that draws your agents as a small animated team. You give it your cards, it draws them and plays what changed since last time. It runs in any page or app that has React.

![version](https://img.shields.io/github/v/tag/Zacaria/havesome-factories?label=version&color=126557&labelColor=1a2926)
![React](https://img.shields.io/badge/React-%E2%89%A518%20or%20Preact-126557?labelColor=1a2926)
![dependencies](https://img.shields.io/badge/dependencies-none-126557?labelColor=1a2926)
![licence](https://img.shields.io/badge/licence-MIT-126557?labelColor=1a2926)

[Website](https://zacaria.github.io/havesome-factories/) · [Live demo](https://zacaria.github.io/havesome-factories/playground/) · [Install](#install) · [Features](#features) · [API](docs/api.md) · [Decisions](docs/decisions.md) · [Releases](https://github.com/Zacaria/havesome-factories/releases)

</div>

## Install

```sh
curl -fLO https://github.com/Zacaria/havesome-factories/releases/latest/download/havesome-factories.js
```

Save this next to it as `index.html`, run `python3 -m http.server`, then open http://localhost:8000:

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

It is one readable ES module, with its images and styles inside and no dependency. In your app, import the file and pass your own React (18 or later, or `preact/compat`). A card needs only an `id` and a `room`. Render again with the new state, and the scene plays the difference. Nothing is downloaded at run time: you [pin a version](docs/api.md#pin-a-version) and ship the file.

## Features

### Watch the work move

A card that starts walks to its desk. A delivered one leaves with its parcel.

<img src="docs/img/queue.gif" alt="Robot House: a delivered card leaves with its parcel while another one starts" width="100%">

### See what waits on you

In Neo-Tokyo Rooftop, the paper screens light up and the hero calls with « ! » until you answer. Blocked cards stand behind the barricade.

<img src="docs/img/forge.png" alt="Neo-Tokyo Rooftop: heroes fighting drones on a night roof, each in its project's colour, lit paper screens around the one that waits, a red and white barricade around the blocked one" width="100%">

### Read a card at a glance

In Italian Kitchen and French Kitchen, the apron is the project, the cook is the model, the dish grows with the turns and the hat with the thinking. A bubble shows what the card is doing.

<img src="docs/img/kitchens.png" alt="Italian Kitchen and French Kitchen: cooks in coloured aprons, dishes and copper pots of different sizes, hats from low to very tall, and a bubble over each head" width="100%">

### Put your logos on the team

In Robot Workshop, each robot wears its project's logo, and its screens pile up with the turns.

<img src="docs/img/workshop.png" alt="Robot Workshop: robots of five shapes at their desks, each with its project's logo on the chest and one to three screens" width="100%">

### Go from a card to its project

Hover, focus or touch a character to get the project's name and its public links.

<img src="docs/img/bubble.png" alt="Robot House: a bubble over a robot with the name Corner Shop and two links" width="100%">

<sub>Demo data. Every scene plays in the [live demo](https://zacaria.github.io/havesome-factories/playground/), published from `main`.</sub>

Scenes do not all show the same things. Each one declares its `capabilities`, and you can turn any of them off: see [which scene shows what](docs/api.md#capabilities).

## Contribute

```sh
npm ci
npm run demo     # fictional team on http://localhost:4173/playground/
npm test         # builds, then checks the API and every scene in a browser
```

A new scene or a new look is welcome: [how to add one](docs/develop.md). See [Contributing](CONTRIBUTING.md) for commit and pull request titles.

## Contributors

<a href="https://github.com/Zacaria/havesome-factories/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=Zacaria/havesome-factories" alt="Contributors to havesome-factories">
</a>
