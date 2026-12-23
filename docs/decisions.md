# Decisions

Decided by Zacaria on 2026-12-23:

1. The scenes live in this public repository and are shared by [Pilotage](https://github.com/Zacaria/hermes-pilotage) and https://www.havesomecode.io/factory.
2. Pilotage ships a built copy at a pinned version, so it still installs on its own. A new version of the scenes arrives with a Pilotage update. There is no message between plugins.
3. All factories live in this repository. Installing external factories is out of scope for now.
4. A scene is configurable: characters per model, for example, are an option that a factory may or may not support.
5. The public page receives only random card ids, rooms, times, the slot count, the model family, an anonymous project key and the aura level. Never a title, a project name, a logo, a model version or an exact turn count.
6. On the public page, the visitor chooses the factory. All factories show the same live cards.
7. A card may carry a project name and a link, or the mention « private ». The scene then shows a bubble. The host provides the texts; without them nothing shows.

Choices made while building, open to change:

8. Queue is the default on the public page until Zacaria validates the new Forge.
9. The current Forge is here as it was in Pilotage 3.41.0. Its Neo-Tokyo replacement, with characters per model and auras, comes in a later version.
10. Line stays in Pilotage: it is a row of squares without animation, and Pilotage falls back to it when a scene fails.
