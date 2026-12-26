# API

The file exports one name, `HavesomeFactories`.

| Member | What it is |
|---|---|
| `withReact(React)` | Returns the `Factory` component. Call it once, outside your components. React 18 or later, or `preact/compat` |
| `factories` | The scenes: `{ id, name, capabilities }`. Fill your own selector with it |
| `version` | The version of the file |
| `css` | The styles, for information: `Factory` already brings them, in a page as in a shadow root |

The file can also be pasted whole into another ES module: it declares nothing else.

A factory never calls a network. You read your own data, build the state, and handle clicks, lists and settings.

```jsx
const Factory = HavesomeFactories.withReact(React)

<Factory factory="workshop" state={state} capabilities={{ thinking: false }} onCard={card => open(card.id)} />
```

## Props

All are optional.

| Prop | Meaning |
|---|---|
| `factory` | The `id` of a scene: `queue`, `forge`, `trattoria`, `bistrot` or `workshop`. Unknown or missing: `queue` |
| `state` | What to draw, [see below](#state). Missing: an empty factory with its free stations |
| `capabilities` | What to turn off: `{ project: false }` draws the scene as if no card had a project. Everything the scene can show is on by default |
| `labels` | Texts to replace, [see below](#labels) |
| `big` | Enlarged drawing with targets of 44 px at least. Everybody is shown: the drawing grows and your page scrolls |
| `onCard(card)` | A card was pressed; you get your own card object back. Without it, cards are not buttons |
| `onMore()` | « +N » was pressed. Without it, « +N » is plain text |
| `onError(error)` | A scene could not load its images. Robot House is already drawn instead, with a retry button |

## Scenes

| `id` | `name` | What you see |
|---|---|---|
| `queue` | Robot House | A house seen from above: robots wait outside, work at a desk, then leave with a parcel |
| `forge` | Neo-Tokyo Rooftop | A night roof in Neo-Tokyo: each card is a hero that fights a drone while at work. Ready cards wait behind a glass railing, scheduled ones sleep behind bricks. Paper screens light up around a card that waits on you and calls with « ! ». Blocked cards stand behind a barricade. Heroes go from one zone to the other by the doors |
| `trattoria` | Italian Kitchen | A warm Italian kitchen, with Neo-Tokyo Rooftop's zones and doors. A delivery leaves with its pizza boxes |
| `bistrot` | French Kitchen | A French restaurant kitchen in steel and copper, with the same zones and doors. A delivery leaves under a silver cloche |
| `workshop` | Robot Workshop | Robot House's rooms with one robot shape per model. A delivery leaves by the belt |

## Capabilities

What each scene can show. A scene ignores what it cannot show, so you can send the same state to all of them.

| | `queue` | `forge` | `trattoria` | `bistrot` | `workshop` |
|---|---|---|---|---|---|
| `project` | Robot's colour, logo or initials | Clothes, name plate | Apron, name plate | Apron, name plate | Robot's colour, logo or initials |
| `activity` | On the screen | Only `idle`: the hero stops | In a bubble | In a bubble | On the screens |
| `about` | Bubble | Bubble | Bubble | Bubble | Bubble |
| `model` | — | One hero each | One cook each, with their own dish | One cook each | One robot each |
| `turns` | — | Flames | Size of the dish | Size of the copper pot | Pile of screens |
| `thinking` | — | Halo | Hat | Hat | Halo |
| `delivered` | — | — | — | — | Count at the exit |

`HavesomeFactories.factories` gives the same table in code, so your settings can offer only what the chosen scene shows:

```js
const { capabilities } = HavesomeFactories.factories.find(f => f.id === 'queue')
// ['project', 'activity', 'about']
```

The levels, the same in every scene:

| | Nothing or 1st level | 2nd | 3rd | 4th |
|---|---|---|---|---|
| `turns` | under 20 | 20 and more | 50 and more | 100 and more |
| Neo-Tokyo Rooftop | no flame | yellow sparks | orange flames | red flames with lightning |
| Kitchens | smallest dish | bigger | bigger | biggest |
| Robot Workshop | 1 screen | 2 screens | 3 screens | 3 red screens |
| `thinking` | not given | `1` light | `2` normal | `3` intense |
| Neo-Tokyo Rooftop, Robot Workshop | no halo | dots | a whole ring | a ring with rays |
| Kitchens | no hat | low hat | tall hat | huge hat |

| `model` | Neo-Tokyo Rooftop | Kitchens | Robot Workshop |
|---|---|---|---|
| `haiku` | courier on skates | kitchen hand | drone |
| `sonnet` | swordsman | cook | two legs |
| `opus` | floating medium | grandmother | tracks |
| `gpt` | mecha | robot | jointed arm |
| `other`, anything else or nothing | monk | stout chef | small robot |

No scene writes the model or the number of turns: your `onCard` can show them.

## State

Every field is optional.

| Field | Meaning and fallback |
|---|---|
| `cards` | The cards, in order. Fallback: none |
| `slots` | Stations that take a new card. Fallback: one per card at work. `0`: no new card is taken |
| `closedSlots` | Extra stations drawn closed. Fallback: none |
| `done` | Ids delivered since the previous state: they leave with a parcel. A card that disappears without being here simply leaves |
| `delivered` | How many cards were delivered. Nothing without it |
| `later` | Scheduled cards you did not list: shown as « +N » |
| `projects` | By project key: `{ name, logo, colour }`, all optional. `logo` is an image URL (use a `data:` URL to load nothing), `colour` a plain CSS colour such as `#e8565c` |

### Card

| Field | Required | Meaning and fallback |
|---|---|---|
| `id` | yes | Stable and unique: follows a card from one state to the next |
| `room` | yes | `ready`, `scheduled`, `work`, `mine` (waits on the owner) or `blocked`. A card in another room is not drawn |
| `title` | no | Read on hover and by screen readers |
| `status` | no | Your own words for the card's situation (« blocked since 14:05 »). Fallback: the label of its room |
| `stale` | no | At work, without news: the character stops |
| `project` | no | Key that groups cards: colour, initials, logo. Without it, a colour from the card's id and no logo |
| `activity` | no | At work: `write`, `run`, `read`, `browse`, `delegate`, `think` or `idle`. Fallback: `think` |
| `about` | no | The [bubble](#bubble). Nothing without it |
| `model` | no | `haiku`, `sonnet`, `opus`, `gpt` or `other`. Fallback: `other` |
| `turns` | no | How many turns the card took. Fallback: `0` |
| `thinking` | no | How hard the card thinks: `1`, `2` or `3`, shown at work only. Screen readers and the tooltip say it after the status. You set the level: the factory measures nothing. Anything else: not shown |

### Bubble

`about: { name, links: [{ kind, url, label }] }` opens a bubble with the project's name, then one line per public link, with a globe or the GitHub mark (`kind`: `site` or `github`). Without `label`, the address is shown. Only HTTP(S) links are used. `about: { private: true }` opens a bubble with a padlock.

It opens on hover (it closes when the mouse leaves), on keyboard focus (Tab goes through the links one after another then returns to the character, Escape closes) and on touch. On touch, when `onCard` is also set, the first press opens the bubble and the second one the card.

## Labels

Every label has an English fallback. `{count}` and `{slots}` are replaced.

| Label | Fallback | Label | Fallback |
|---|---|---|---|
| `ready` | Ready · {count} | `more` | {count} more, enlarge to see them |
| `scheduled` | Scheduled · {count} | `later` | {count} more scheduled later |
| `work` | At work · {count} | `closes` | closes after this card |
| `workOf` | At work · {count}/{slots} | `private` | Private |
| `mine` | Waiting on you · {count} | `projects` | Projects |
| `blocked` | Other blocked · {count} | `allProjects` | Show every project |
| `exit` | Exit | `failed` | This scene could not load: Robot House is shown instead. |
| `delivered` | Done | `retry` | Retry |
| `statusReady`, `statusScheduled`, `statusWork`, `statusMine`, `statusBlocked` | ready, scheduled, at work, waiting on you, blocked | `free` | free |
| `thinkingLight`, `thinkingNormal`, `thinkingIntense` | light thinking, normal thinking, intense thinking | | |

## Colours

Set these CSS variables on a parent; each has a fallback that follows the page's light or dark `color-scheme`: `--factory-ink`, `--factory-muted`, `--factory-bg`, `--factory-panel`, `--factory-line`, `--factory-line-strong`, `--factory-accent`, `--factory-ok`, `--factory-yellow`, `--factory-green`, `--factory-blue`, `--factory-purple`, `--factory-red`, `--factory-radius-chip`, `--factory-radius-control`, `--factory-font`, `--factory-mono`.

A logo may have any shape: Robot Workshop shows it whole on a square, dark or light depending on which one its edge shows on. An image from another site that does not allow reading (CORS) gets a grey square.

## Good to know

- The scenes keep moving under « Reduce motion », slowly and without flashes.
- The drawing of Neo-Tokyo Rooftop and of the kitchens pauses when off screen or in a hidden tab.
- The factory remembers which card sits where, so an enlarged copy shows the same places.
- If your state can hold something unexpected, wrap `Factory` in your own error boundary.

## Pin a version

Ship one exact version and check its fingerprint. Nothing is downloaded at run time.

```sh
curl -fLO https://github.com/Zacaria/havesome-factories/releases/download/v0.8.0/havesome-factories.js
curl -fLO https://github.com/Zacaria/havesome-factories/releases/download/v0.8.0/SHA256SUMS
sha256sum -c SHA256SUMS
```

To update, change the number and the fingerprint, then ship your app. Patch: a fix. Minor: a new factory, field or label; until 1.0 it may also change the API, and the release notes say so.
