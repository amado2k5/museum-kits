# Releasing a package

A person releases. An agent may prepare the version, the changelog and the commands below, and stops there. A version on npm is final: it cannot be replaced, only followed by the next.

## The first version of a package

npm can only trust a workflow for a package that exists, so the first one is published by hand.

1. Create the `museum-kits` organisation (free, for public packages): https://www.npmjs.com/org/create
2. `npm login`
3. In the package's folder: `npm publish --access public`
4. On npmjs.com, in the package's settings, add a **trusted publisher**: GitHub Actions, `amado2k5`, `museum-kits`, workflow `release-npm.yml`, environment `release`.
5. In this repository: Settings, Environments, `release`, and add yourself as **required reviewer**. Do this before the first tag: without it a tag publishes unasked.

## Every later version

1. Raise `version` in the package's `package.json`, and give it a `## x.y.z` section in its `CHANGELOG.md`. Merge that.
2. `git tag scroll-scenes@0.2.0 && git push origin scroll-scenes@0.2.0`
3. Approve the run in the Actions tab.
