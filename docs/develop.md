# Develop

```sh
npm ci
npm run demo     # fictional team on http://localhost:4173
npm test         # builds, then checks the API and every scene in a browser
```

`CHROMIUM=/usr/bin/chromium npm test` uses a browser you already have.

## Add a scene

1. For another look of the Forge or the kitchens, write a theme like `src/bistrot.js`: the engine stays the same. For anything else, draw the scene in `src/`.
2. Declare its `id`, `name` and `capabilities` in `src/index.js`. List only what it draws.
3. Give every optional field a fallback: the scene must work with cards that hold only an `id` and a `room`.
4. Add its column to [the table of capabilities](api.md#capabilities).

## Release

1. `npm version minor --sign-git-tag -m "Release %s"`
2. `git push --follow-tags`

The tag runs the tests, then publishes the file and its fingerprint. A tag with a suffix, such as `v0.9.0-beta.1`, is published as a pre-release.
