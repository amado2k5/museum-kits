# Publish everywhere, from one tag

Two workflow files that release a JavaScript or Python package from a git tag, plus the notes that save a second attempt. Taken from the release job that publishes [Cookwala](https://cookwala.ai)'s packages to PyPI, npm, Maven Central, NuGet, Homebrew and GitHub's container registry.

```bash
npx github:amado2k5/museum-kits release add npm      # or: pypi, container
```

They publish with **trusted publishing** where the registry has it: the registry trusts this workflow in this repository, and no token is stored anywhere.

## Set it up once (a person does this)

1. In the repository: Settings, Environments, new environment `release`, with yourself as required reviewer. Nothing publishes until you approve the run.
2. **npm**: the package must exist first. Publish 0.1.0 by hand, then in the package's settings add a trusted publisher: GitHub Actions, your repository, `release-npm.yml`, environment `release`.
3. **PyPI**: Publishing, add a pending publisher, with `release-pypi.yml` and `release`. This works before the package exists.
4. **Container**: nothing to set up; it uses GitHub's own registry.

## Release

Set the version in the package, commit, then `git tag v0.2.0 && git push origin v0.2.0`. The job stops if the tag and the version differ.

## What we learned

- **A published version is final.** Registries refuse the same number twice, so every step first asks whether the version is there and skips it. A run that failed half way can then simply be run again.
- **Install it like a stranger before you publish**: pack it, install the packed file into an empty folder, run it. That finds missing files that no unit test does.
- Give each registry its own workflow file. One registry's bad day should not stop the others.
- A page that lists install commands goes out of date. Test the commands on a schedule.
- NuGet has trusted publishing too (`NuGet/login`). Maven Central needs a verified domain, a signing key and a user token.
- Publishing is a person's decision. An agent prepares the version, the notes and the tag command; you push the tag and approve the run.
