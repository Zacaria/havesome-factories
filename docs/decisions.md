# Decisions

Decided by Zacaria on 2026-12-23:

1. The scenes live in this public repository and are shared by [Pilotage](https://github.com/Zacaria/hermes-pilotage) and https://www.havesomecode.io/factory.
2. Pilotage ships a built copy at a pinned version, so it still installs on its own. A new version of the scenes arrives with a Pilotage update. There is no message between plugins.
3. All factories live in this repository. Installing external factories is out of scope for now.
4. A scene is configurable: characters per model, for example, are a capability that a factory may or may not have.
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
15. Two kitchens stand beside the Forge, the Trattoria and the Bistrot, with the same zones, walls and doors (« ok pour le bistrot », « oui », 2026-12-24). The Forge keeps its look, its halo and its pictures. In the kitchens the chef's hat takes the halo's place (rule 24): the harder a card thinks, the taller the hat, and no hat without a measure. The dish or the pot on the table shows the turns in place of the flames, and a bubble shows what the card is doing. He approved both (« Ok intègre », 2026-12-24), so they are stable from 0.8.0 and Pilotage takes them.
16. The module is used like a library: its inputs are explicit, and each scene says which hints it can bring out (« certains display permettent de mettre en évidence des indices, d'autres non, ce sont des capabilities », 2026-12-24).
17. The site is the library's landing page, in the direction of the night tower, chosen among three (« 1 », 2026-12-25). The demo moved to `/playground/`; its old links still work.

Choices made while building, open to change:

18. A model always gives the same hero in the Forge; an unknown one gives the monk. The project colours the clothes, and the flames keep their own colours, never the project's.
19. Line stays in Pilotage: it is a row of squares without animation, and Pilotage falls back to it when a scene fails.
20. The Workshop is called `workshop`.
21. On a phone, the Workshop's rooms are one robot high under their title, so no robot reaches it. Cards without room are behind « +N ».
22. In the Forge, ready cards wait behind a glass railing, scheduled ones behind a brick wall, those that wait on the owner behind paper screens that light up, and blocked ones behind a red and white barricade. At work is the open roof.
23. The Forge's heroes go from zone to zone by the doors. A delivery leaves by a passage between the two rooms on the right, never through « Waiting on you ». A project plate comes back when its hero stops, so no name passes over another.
24. The halo is violet in both scenes, the one colour neither the flames nor the red screens use, and its shape changes with the level (dots, ring, ring with rays), so it can be read without its colour. It stays behind the head.
25. The three scenes share one engine (`forge.js`, `forge-layout.js`, `forge-stage.js`, `forge-decor.js`). A theme only brings its pictures, its colours and materials, its sizes, and how its characters are drawn. The two kitchens also share their cooks (`kitchen.js`).
26. In a kitchen, one walks along the front of the tables and between two columns, never through a table. Enlarged, its rows are farther apart than the Forge's, so that no project plate hides a hat or a bubble.
27. A card gives its `turns` and nothing else for them: the former `aura` level said the same thing twice and is gone in 0.8.0. Every scene that shows the turns uses the same steps, 20, 50 and 100, and none writes the number. A host that must not tell the exact number can send the step.
28. A scene lists its `capabilities` and drops every field it does not list. A host turns one off with `capabilities={{ project: false }}`. `title`, `status` and `stale` are not capabilities: every scene shows them.
29. The component brings its own styles, inside its own element, so it works in a shadow root too. The file stays one ES module with one export, and is not published on npm.
