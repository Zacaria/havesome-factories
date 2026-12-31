# Contributing

See [Develop](docs/develop.md) for setup, tests, and how to add a scene.

## Commit messages and pull request titles

Use Conventional Commits: `type(scope)!: description`. Use a lowercase type, an optional nonempty scope without spaces, and an optional `!` for breaking changes. Write a nonempty description in English.

Examples:

- `feat(queue): show waiting cards`
- `fix!: remove the old API`

Pull requests check the title, every commit message, and the code. The title check cannot determine whether the description is English.

Run the checks locally:

```sh
npx --yes --package @commitlint/cli@21.3.0 --package @commitlint/config-conventional@21.3.0 commitlint --from <base-sha> --to <head-sha> --verbose
npx --yes @biomejs/biome@2.6.12 lint .
```

Optionally, install [Lefthook](https://lefthook.dev/) and run `lefthook install` to check commits and code on commit and push.
