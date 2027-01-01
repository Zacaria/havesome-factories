# Contributing

See [Develop](docs/develop.md) for setup, tests, and how to add a scene.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md), and report vulnerabilities as described in the [security policy](SECURITY.md).

## Commit messages and pull request titles

Use Conventional Commits: `type(scope)!: description`. Use a lowercase type, an optional nonempty scope without spaces, and an optional `!` for breaking changes. Write a nonempty description in English.

Examples:

- `feat(queue): show waiting cards`
- `fix!: remove the old API`

Pull requests check the title, every commit message, and the code. Every push to `main` is checked again, and a lint warning fails like an error. The title check cannot determine whether the description is English.

Run the checks locally:

```sh
npx --yes --package @commitlint/cli@21.3.0 --package @commitlint/config-conventional@21.3.0 commitlint --from <base-sha> --to <head-sha> --verbose
npx --yes @biomejs/biome@2.6.12 format --write .   # formats the code
npx --yes @biomejs/biome@2.6.12 ci . --error-on-warnings  # checks format and lint, warnings included
uvx --from actionlint-py==1.7.12.25 actionlint     # checks the workflows
```

Optionally, install [Lefthook](https://lefthook.dev/) and run `lefthook install` to check commits and code on commit and push.

## Releases

The [release steps](docs/develop.md#release) add the new version to [CHANGELOG.md](CHANGELOG.md) from the `feat` and `fix` commits. The pushed tag then creates the GitHub release.
