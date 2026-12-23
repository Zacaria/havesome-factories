# havesome-factories

Animated scenes that show agents at work. You provide a state, a factory draws and animates it.

Status: specification. The scenes are being moved here from [hermes-pilotage](https://github.com/Zacaria/hermes-pilotage).

## Principle

- The host reads its own data, builds the state and handles clicks, lists and settings.
- The factory draws the state and animates what changed since the previous one.
- A factory never calls a network, a Kanban board or Hermes.

## State

| Field | Required | Meaning |
|---|---|---|
| `slots` | no | Number of workstations. Fallback: the number of cards at work |
| `cards[].id` | yes | Stable identifier, used to follow a card from one state to the next |
| `cards[].room` | yes | `ready`, `scheduled`, `work`, `mine` or `blocked` |
| `cards[].model` | no | Model family: `haiku`, `sonnet`, `opus`, `gpt` or `other` |
| `cards[].project` | no | Key that groups the cards of one project. The host may add a colour, a name and a logo |
| `cards[].aura` | no | `0` to `3`: under 20 turns, 20+, 50+, 100+ |

The host also provides the labels, so the same room can have a different name in each place.

## Options

Each factory declares the optional fields it uses. It ignores the others and has a fallback for every missing one.

| Factory | Uses |
|---|---|
| Queue | project |
| Line | none |
| Forge | model, project, aura |

## Decisions

Decided by Zacaria on 2026-12-23:

1. The scenes live in this public repository and are shared by Pilotage and https://www.havesomecode.io/factory.
2. Pilotage ships a built copy, so it still installs on its own. A new version of the scenes arrives with a Pilotage update.
3. All factories live in this repository. Installing external factories is out of scope for now.
4. A scene is configurable: characters per model, for example, are an option that a factory may or may not support.
5. The public page receives only random card ids, rooms, times, the slot count, the model family, an anonymous project key and the aura level. Never a title, a project name, a logo, a model version or an exact turn count.
6. On the public page, the visitor chooses the factory. All factories show the same live cards.

Agent's choices, open to change:

7. Queue is the default on the public page until Zacaria validates the new Forge.
8. The previous Forge is not moved here. Only its Neo-Tokyo replacement is.
