# Decisions

Decided by Zacaria on 2026-12-23:

1. The scenes live in this public repository and are shared by [Pilotage](https://github.com/Zacaria/hermes-pilotage) and https://www.havesomecode.io/factory.
2. Pilotage ships a built copy at a pinned version, so it still installs on its own. A new version of the scenes arrives with a Pilotage update. There is no message between plugins.
3. All factories live in this repository. Installing external factories is out of scope for now.
4. A scene is configurable: characters per model, for example, are an option that a factory may or may not support.
5. The public page receives only random card ids, rooms, times, the slot count, the model family, an anonymous project key, the aura level and, for a project already published on https://www.havesomecode.io/projets, its public id. Never a title, the name or id of any other project, a logo, a model version or an exact turn count.
6. On the public page, only Queue is shown, live: the previous Forge was not understandable there.
7. A card may carry a project name and a link, or the mention « private ». The scene then shows a bubble. The host provides the texts; without them nothing shows.
8. The Forge is a Neo-Tokyo roof (direction C; black-and-white manga only if C did not work once built, and it does). It never takes more height than Queue at the same width.
9. At first glance, without explanation, one must see who works, on which project, what waits and what is blocked. An effect that hurts this goes away.
10. The Forge was worked on here until Zacaria liked it. He did on 2026-12-23, so Pilotage takes it from 0.2.0.

Choices made while building, open to change:

11. A model always gives the same hero in the Forge; an unknown one gives the monk. The project colours the clothes, and the flames keep their own colours, never the project's.
12. Line stays in Pilotage: it is a row of squares without animation, and Pilotage falls back to it when a scene fails.
