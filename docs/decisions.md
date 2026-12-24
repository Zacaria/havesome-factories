# Decisions

Decided by Zacaria on 2026-12-23:

1. The scenes live in this public repository and are shared by [Pilotage](https://github.com/Zacaria/hermes-pilotage) and https://www.havesomecode.io/factory.
2. Pilotage ships a built copy at a pinned version, so it still installs on its own. A new version of the scenes arrives with a Pilotage update. There is no message between plugins.
3. All factories live in this repository. Installing external factories is out of scope for now.
4. A scene is configurable: characters per model, for example, are an option that a factory may or may not support.
5. The public page receives only random card ids, rooms, times, the slot count, the model family, an anonymous project key, the aura level and, for a project already published on https://www.havesomecode.io/projets, its public id. Never a title, the name or id of any other project, a logo, a model version or an exact turn count.
6. On the public page, only Queue is shown, live: the previous Forge was not understandable there.
7. A card may carry a project name and its public links (site, GitHub), or the mention « private ». The bubble starts with the name, then one line with a pictogram per link. The host provides the texts; without them nothing shows.
8. The Forge is a Neo-Tokyo roof (direction C; black-and-white manga only if C did not work once built, and it does). It never takes more height than Queue at the same width.
9. At first glance, without explanation, one must see who works, on which project, what waits and what is blocked. An effect that hurts this goes away.
10. The Forge was worked on here until Zacaria liked it. He did on 2026-12-23, so Pilotage takes it from 0.2.0.
11. A third scene, the Workshop, follows mock-up B (« Go pour la B »): the Queue's look, one silhouette per model, any logo on the chest, screens that pile up at 20 and 50 turns and turn red at 100. He approved the demo on 2026-12-23 (« OK »), so it is stable from 0.4.0 and Pilotage takes it.
12. The Workshop writes neither the model name nor the turn count, neither under a robot nor in its tooltip. The robot's shape and the pile of screens give a rough idea; the host shows the detail, from `onCard`, in its own pop-up (Pilotage: the card pop-up, as in its Kanban).
13. The Forge stays on its roof. Its zones have no coloured floor: walls, barriers and doors separate them (« des murs ou des barrières ou des portes », 2026-12-24). A street was tried the same day in 0.6.0-beta.1 and refused. He approved them on 2026-12-24 (« parfait, reporte ca dans Pilotage »), so it is stable from 0.6.0 and Pilotage takes it.
14. A card may say how hard it thinks (light, normal, intense), shown at work by a halo around the head in the Forge and the Workshop (2026-12-24). The host gives the level: thresholds and measures stay in Pilotage. The flames and the screens keep their meaning, the turns.

Choices made while building, open to change:

15. A model always gives the same hero in the Forge; an unknown one gives the monk. The project colours the clothes, and the flames keep their own colours, never the project's.
16. Line stays in Pilotage: it is a row of squares without animation, and Pilotage falls back to it when a scene fails.
17. The Workshop is called `workshop`. It takes an exact number of `turns` when the host has one, otherwise the `aura` level, so the public page can use it without giving a turn count.
18. On a phone, the Workshop's rooms are one robot high under their title, so no robot reaches it. Cards without room are behind « +N ».
19. In the Forge, ready cards wait behind a glass railing, scheduled ones behind a brick wall, those that wait on the owner behind paper screens that light up, and blocked ones behind a red and white barricade. At work is the open roof.
20. The Forge's heroes go from zone to zone by the doors. A delivery leaves by a passage between the two rooms on the right, never through « Waiting on you ». A project plate comes back when its hero stops, so no name passes over another.
21. The halo is violet in both scenes, the one colour neither the flames nor the red screens use, and its shape changes with the level (dots, ring, ring with rays), so it can be read without its colour. It stays behind the head.
