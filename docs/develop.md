# Develop

```sh
npm ci
npm run demo     # the site on http://localhost:4173, the fictional team on /playground/
npm test         # builds, then checks the API and every scene in a browser
```

`CHROMIUM=/usr/bin/chromium npm test` uses a browser you already have.

## The site

`main` is published on https://zacaria.github.io/havesome-factories/. The landing page (`demo/landing/`) takes its text from `content/landing.md` and what each capability does from [the API's table](api.md#capabilities): change them there. The code of its install steps is run as written by `tests/landing.test.js`. The playground is `demo/playground/`.

## Add a scene

1. For another look of Neo-Tokyo Rooftop or the kitchens, write a theme like `src/bistrot.js`: the engine stays the same. For anything else, draw the scene in `src/`.
2. Declare its `id`, `name` and `capabilities` in `src/index.js`. List only what it draws.
3. Give every optional field a fallback: the scene must work with cards that hold only an `id` and a `room`.
4. Add its column to [the table of capabilities](api.md#capabilities).

## Release

1. `npm version minor --sign-git-tag -m "chore: release %s"`, which also adds the version to `CHANGELOG.md`
2. `git push --follow-tags`

The tag runs the tests, then publishes the file and its fingerprint. A tag with a suffix, such as `v0.9.0-beta.1`, is published as a pre-release.
